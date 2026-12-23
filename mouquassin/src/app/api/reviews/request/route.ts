import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/api-auth";
import { buildReviewLinksForOrder, buildWhatsAppReviewMessage, sendReviewRequestEmailIfPossible, sendReviewRequestNtfy } from "@/lib/review-request";

export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const body = await request.json().catch(() => ({}));
    const orderId = String(body?.orderId || "");
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
    }

    await connectToDatabase();
    const order = await Order.findById(orderId);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const links = buildReviewLinksForOrder({ _id: String(order._id), items: order.items as Array<{ productId?: string; name?: string }> });
    if (links.length === 0) {
      return NextResponse.json({ error: "No review links could be generated" }, { status: 400 });
    }

    const emailResult = await sendReviewRequestEmailIfPossible({
      email: String((order as unknown as { email?: string }).email || ""),
      customerName: String(order.customerName || ""),
      links,
    });

    await sendReviewRequestNtfy({
      orderId: String(order._id),
      customerName: String(order.customerName || ""),
      phone: String(order.phone || ""),
      links,
      emailed: Boolean(emailResult.emailed),
    });

    if (!(order as unknown as { reviewRequestSentAt?: Date }).reviewRequestSentAt) {
      (order as unknown as { reviewRequestSentAt?: Date }).reviewRequestSentAt = new Date();
      await order.save();
    }

    const message = buildWhatsAppReviewMessage(String(order.customerName || ""), links);
    return NextResponse.json({
      ok: true,
      emailed: Boolean(emailResult.emailed),
      links,
      message,
      phone: String(order.phone || ""),
    });
  } catch (error) {
    console.error("Review request failed:", error);
    return NextResponse.json({ error: "Failed to send review request" }, { status: 500 });
  }
}
