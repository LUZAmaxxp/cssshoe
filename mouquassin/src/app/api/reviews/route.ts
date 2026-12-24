import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import { requireAdmin } from "@/lib/api-auth";
import { fetchProductReviews, getReviewStats } from "@/lib/shop-data";
import {
  finalizeReviewStatsFacet,
  reviewListQuerySchema,
  serializePublicReview,
} from "@/lib/review-utils";

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

function serializeAdminReview(r: {
  _id: unknown;
  productId: string;
  orderId: string;
  status: string;
  customerName: string;
  city?: string;
  rating: number;
  text: string;
  createdAt: Date;
  verifiedPurchase: boolean;
  size?: string;
  fit?: string;
  tags?: string[];
  photos?: string[];
  featured?: boolean;
  reply?: { text?: string; createdAt?: Date };
}) {
  return {
    ...serializePublicReview(r as never),
    productId: r.productId,
    orderId: r.orderId,
    status: r.status,
    city: r.city || "",
    reply: typeof r.reply?.text === "string" ? r.reply.text : "",
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const status = searchParams.get("status");
  const admin = searchParams.get("admin") === "1";

  if (admin) {
    const guard = await requireAdmin();
    if (guard) return guard;
    await connectToDatabase();
    const filter: Record<string, unknown> = {};
    if (status && ["pending", "approved", "rejected"].includes(status)) filter.status = status;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) filter.productId = productId;
    const rows = await Review.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return NextResponse.json({ reviews: rows.map((r) => serializeAdminReview(r as never)) });
  }

  const parsed = reviewListQuerySchema.safeParse(Object.fromEntries(searchParams.entries()));
  if (!parsed.success) {
    return NextResponse.json(
      {
        reviews: [],
        total: 0,
        page: 1,
        hasMore: false,
        summary: finalizeReviewStatsFacet(null),
      },
      { headers: PUBLIC_CACHE_HEADERS }
    );
  }

  const [list, summary] = await Promise.all([
    fetchProductReviews(parsed.data),
    getReviewStats(parsed.data.productId),
  ]);

  return NextResponse.json({ ...list, summary }, { headers: PUBLIC_CACHE_HEADERS });
}
