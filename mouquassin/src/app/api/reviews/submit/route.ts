import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Review from "@/models/Review";
import Order from "@/models/Order";
import { verifyReviewToken } from "@/lib/review-token";
import { rateLimiters, getClientIp } from "@/lib/rate-limit";
import { deriveReviewSize, parseReviewExtras } from "@/lib/review-utils";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.orders(ip);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  try {
    const body = await request.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const rating = Number(body?.rating);
    const text = String(body?.text || "").trim();
    const customerName = String(body?.customerName || "").trim();
    const city = String(body?.city || "").trim();

    const verified = verifyReviewToken(token);
    if (!verified)
      return NextResponse.json({ error: "Invalid or expired review link" }, { status: 400 });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be 1-5" }, { status: 400 });
    }
    if (text.length < 5 || text.length > 1200) {
      return NextResponse.json({ error: "Review text is required" }, { status: 400 });
    }
    if (customerName.length < 2 || customerName.length > 80) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const extrasResult = parseReviewExtras({ fit: body?.fit, tags: body?.tags });
    if (!extrasResult.ok) {
      return NextResponse.json({ error: extrasResult.error }, { status: 400 });
    }
    const { fit, tags } = extrasResult.extras;

    await connectToDatabase();

    const order = await Order.findById(verified.orderId).lean();
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.status === "cancelled")
      return NextResponse.json({ error: "Order not eligible" }, { status: 400 });

    const orderedProduct = (order.items || []).some(
      (it: { productId?: string }) => String(it.productId) === String(verified.productId)
    );
    if (!orderedProduct)
      return NextResponse.json({ error: "Product not found in order" }, { status: 400 });

    // Never trust a client-submitted size: derive it from the matching order item.
    const size = deriveReviewSize(
      order.items as Array<{ productId?: unknown; size?: unknown }>,
      verified.productId
    );

    const existing = await Review.findOne({
      orderId: verified.orderId,
      productId: verified.productId,
    }).lean();
    if (existing) return NextResponse.json({ ok: true, alreadySubmitted: true });

    await Review.create({
      productId: verified.productId,
      orderId: verified.orderId,
      customerName,
      city: city || undefined,
      rating,
      text,
      status: "pending",
      verifiedPurchase: true,
      ...(size ? { size } : {}),
      ...(fit ? { fit } : {}),
      ...(tags ? { tags } : {}),
      featured: false,
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Review submit failed:", e);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
