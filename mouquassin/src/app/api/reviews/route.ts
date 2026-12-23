import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import { requireAdmin } from "@/lib/api-auth";

function serializeReview(r: { _id: unknown; productId: string; orderId: string; customerName: string; city?: string; rating: number; text: string; status: string; verifiedPurchase: boolean; createdAt: Date }) {
  return {
    _id: String(r._id),
    productId: r.productId,
    orderId: r.orderId,
    customerName: r.customerName,
    city: r.city || "",
    rating: r.rating,
    text: r.text,
    status: r.status,
    verifiedPurchase: r.verifiedPurchase,
    createdAt: r.createdAt?.toISOString?.() || r.createdAt,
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
    return NextResponse.json({ reviews: rows.map((r) => serializeReview(r as never)) });
  }

  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
    return NextResponse.json({ reviews: [], summary: { count: 0, average: 0 } });
  }

  await connectToDatabase();
  const rows = await Review.find({ productId, status: "approved" })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const reviews = rows.map((r) => serializeReview(r as never));
  const count = reviews.length;
  const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  return NextResponse.json({ reviews, summary: { count, average } });
}
