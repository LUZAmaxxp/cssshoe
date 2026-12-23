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
  const orderId = String(searchParams.get("orderId") || "");
  const productId = String(searchParams.get("productId") || "");
  if (!mongoose.Types.ObjectId.isValid(orderId) || !mongoose.Types.ObjectId.isValid(productId)) {
    return NextResponse.json({ error: "Invalid orderId or productId" }, { status: 400 });
  }
  await connectToDatabase();
  const order = await Order.findById(orderId).lean();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const orderedProduct = (order.items || []).some((it: { productId?: string }) => String(it.productId) === productId);
  if (!orderedProduct) return NextResponse.json({ error: "Product not in order" }, { status: 400 });

  const token = makeReviewToken(orderId, productId);
  if (!token) return NextResponse.json({ error: "Missing AUTH_SECRET" }, { status: 500 });
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  const path = `/review?token=${encodeURIComponent(token)}`;
  return NextResponse.json({ token, path, url: base ? `${base}${path}` : path });
}
