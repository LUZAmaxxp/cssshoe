import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Product from "@/models/Product";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(request);
  const result = await rateLimiters.like(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 30) }
    );
  }

  try {
    await connectToDatabase();
    const { id } = await params;

    const body = await request.json().catch(() => ({}));
    const action = body?.action === "unlike" ? "unlike" : "like";

    const isUnlike = action === "unlike";
    const update = isUnlike
        ? // Decrement but never below zero
          [{ $set: { likeCount: { $max: [0, { $add: ["$likeCount", -1] }] } } }]
        : { $inc: { likeCount: 1 } };

    // Deliberately no cache invalidation: likeCount staleness is bounded by
    // the products data-cache TTL (≤60s), and the card updates optimistically.
    const product = await Product.findByIdAndUpdate(
      id,
      update,
      isUnlike ? { new: true, updatePipeline: true } : { new: true }
    ).lean();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (action === "like") {
      await AnalyticsEvent.create({ type: "wishlist_add", productId: id });
    }

    return NextResponse.json({ likeCount: product.likeCount ?? 0 });
  } catch (error) {
    console.error("Failed to update like:", error);
    return NextResponse.json(
      { error: "Failed to update like" },
      { status: 500 }
    );
  }
}
