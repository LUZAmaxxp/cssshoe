import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import { productSchema } from "@/lib/validations/product";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import { generateUniqueSlug } from "@/lib/slug";
import { invalidate } from "@/lib/cache";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = await Product.findById(id).lean();
    if (!product || product.isArchived) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    await Product.findByIdAndUpdate(id, { $inc: { viewCount: 1 } });
    await AnalyticsEvent.create({ type: "product_view", productId: id });

    const response = NextResponse.json(product);
    // Every hit must reach the origin (view counting side effect).
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    console.error("Failed to fetch product:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
    const { id } = await params;
    const body = await request.json();

    // Zod strips unknown keys (viewCount, likeCount, …) — blocks mass assignment
    const parsed = productSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Zod 4: .partial() keeps .default() values, so parsed.data may contain keys
    // never sent by the client (images: [], sizes: [], isArchived: false, …).
    // Spreading them would wipe existing data — only apply provided keys.
    const update: Record<string, unknown> = Object.fromEntries(
      Object.entries(parsed.data).filter(([key]) => key in body)
    );

    // Legacy products may not have a slug yet — generate once, never rename
    const existing = await Product.findById(id).select("slug name").lean();
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (!existing.slug) {
      update.slug = await generateUniqueSlug(
        typeof update.name === "string" ? update.name : existing.name,
        id
      );
    }

    const product = await Product.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    invalidate("products:");
    return NextResponse.json(product);
  } catch (error) {
    console.error("Failed to update product:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}
