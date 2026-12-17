import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { productSchema } from "@/lib/validations/product";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import { generateUniqueSlug } from "@/lib/slug";
import { buildProductFilter, resolveSort } from "@/lib/product-filter";
import { cached, invalidate } from "@/lib/cache";

// Fields needed for shop grid (no description, no timestamps)
const SHOP_FIELDS = "_id name slug price images category sizes likeCount";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const result = rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "24")));
    const skip = (page - 1) * limit;

    const filter = buildProductFilter({
      category: searchParams.get("category"),
      search: searchParams.get("search"),
      minPrice: searchParams.get("minPrice"),
      maxPrice: searchParams.get("maxPrice"),
      size: searchParams.get("size"),
      hideOos: searchParams.get("hideOos") === "1",
    });
    const sort = resolveSort(searchParams.get("sort"));

    const [products, total] = await cached(
      `products:api:${searchParams.toString()}`,
      60_000,
      () =>
        Promise.all([
          Product.find(filter)
            .select(SHOP_FIELDS)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .lean(),
          Product.countDocuments(filter),
        ])
    );

    const response = NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

    // Cache for 60s, stale-while-revalidate for 5min
    response.headers.set(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=300"
    );

    return response;
  } catch (error) {
    console.error("Failed to fetch products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// Separate endpoint for categories (lightweight)
export async function HEAD() {
  try {
    await connectToDatabase();
    const categories = await cached("products:categories", 300_000, () =>
      Product.distinct("category", { isArchived: false })
    );
    const response = new NextResponse(null, { status: 200 });
    response.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
    response.headers.set("X-Categories", JSON.stringify(categories));
    return response;
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const ip = getClientIp(request);
  const result = rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  try {
    await connectToDatabase();
    const body = await request.json();

    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const slug = await generateUniqueSlug(parsed.data.name);
    const product = await Product.create({ ...parsed.data, slug });
    invalidate("products:");
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
