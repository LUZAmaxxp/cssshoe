import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import { productSchema } from "@/lib/validations/product";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import { generateUniqueSlug } from "@/lib/slug";
import { buildProductFilter, resolveSort } from "@/lib/product-filter";
import { cached, invalidate } from "@/lib/cache";

// Fields needed for shop grid (no description, no timestamps)
const SHOP_FIELDS = "_id name slug coverImage price images category sizes likeCount";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const result = await rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const pageRaw = Number.parseInt(searchParams.get("page") || "1", 10);
    const limitRaw = Number.parseInt(searchParams.get("limit") || "24", 10);
    const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    const limit = Math.min(50, Math.max(1, Number.isFinite(limitRaw) ? limitRaw : 24));
    const skip = (page - 1) * limit;

    const includeArchived = searchParams.get("includeArchived") === "1";
    if (includeArchived) {
      const adminError = await requireAdmin();
      if (adminError) return adminError;
    }

    const filter = buildProductFilter({
      category: searchParams.get("category"),
      search: searchParams.get("search"),
      minPrice: searchParams.get("minPrice"),
      maxPrice: searchParams.get("maxPrice"),
      size: searchParams.get("size"),
      hideOos: searchParams.get("hideOos") === "1",
      includeArchived,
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
  const result = await rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  try {
    await connectToDatabase();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid product data" }, { status: 400 });
    }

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
    revalidatePath("/shop");
    revalidatePath("/");
    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
