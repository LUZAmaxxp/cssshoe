import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdmin } from "@/lib/api-auth";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import { makeReviewToken } from "@/lib/review-token";

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard) return guard;
  const { searchParams } = new URL(request.url);
  const rawOrderId = String(searchParams.get("orderId") || "").trim();
  const productId = String(searchParams.get("productId") || "").trim();
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return NextResponse.json({ error: "Invalid orderId or productId" }, { status: 400 });
  }

  await connectToDatabase();

  // Accept either the full 24-char order ID or the short ID shown in admin (last 6-12 hex chars, e.g. FF94D2AB).
  let order: { _id: unknown; items?: Array<{ productId?: string }> } | null = null;
  if (/^[0-9a-fA-F]{24}$/.test(rawOrderId)) {
    order = await Order.findById(rawOrderId).lean();
  } else if (/^[0-9a-fA-F]{6,12}$/.test(rawOrderId)) {
    const suffix = rawOrderId.toUpperCase();
    const matches = await Order.find({
      $expr: {
        $eq: [
          { $toUpper: { $substrCP: [{ $toString: "$_id" }, 24 - suffix.length, suffix.length] } },
          suffix,
        ],
      },
    })
      .sort({ _id: -1 })
      .limit(2)
      .lean();
    if (matches.length > 1) {
      return NextResponse.json({ error: "Multiple orders match that short ID; paste the full order ID" }, { status: 400 });
    }
    order = matches[0] ?? null;
  } else {
    return NextResponse.json({ error: "Invalid orderId or productId" }, { status: 400 });
  }

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const orderId = String(order._id);
  const orderedProduct = (order.items || []).some((it) => String(it.productId) === productId);
  if (!orderedProduct) return NextResponse.json({ error: "Product not in order" }, { status: 400 });

  const token = makeReviewToken(orderId, productId);
  if (!token) return NextResponse.json({ error: "Missing AUTH_SECRET" }, { status: 500 });
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  const path = `/review?token=${encodeURIComponent(token)}`;
  return NextResponse.json({ token, path, url: base ? `${base}${path}` : path });
}
