import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import { invalidate } from "@/lib/cache";
import { buildReviewLinksForOrder, sendReviewRequestEmailIfPossible, sendReviewRequestNtfy } from "@/lib/review-request";

const orderUpdateSchema = z.object({
  status: z.enum(["new", "contacted", "confirmed", "shipped", "cancelled"]),
});

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ["contacted", "cancelled"],
  contacted: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};

type StockLike = Record<string, unknown> | Map<string, unknown> | undefined | null;

function hasTrackedSize(stock: StockLike, size: string): boolean {
  if (!stock || typeof stock !== "object") return false;
  if (stock instanceof Map) return typeof stock.get(size) === "number";
  return typeof (stock as Record<string, unknown>)[size] === "number";
}

async function restockOrderItems(items: Array<{ productId?: string; size?: string; qty?: number }>) {
  for (const item of items) {
    if (!item.productId || !item.size || !item.qty || item.qty <= 0) continue;
    if (!/^[0-9a-fA-F]{24}$/.test(item.productId)) continue;
    const product = await Product.findById(item.productId).select("stock").lean();
    if (!product) continue;
    const stock = product.stock as StockLike;
    if (!hasTrackedSize(stock, item.size)) continue;
    await Product.updateOne(
      { _id: item.productId },
      { $inc: { [`stock.${item.size}`]: Math.floor(item.qty) } }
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
  const result = await rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  try {
    await connectToDatabase();
    const { id } = await params;
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid order update" }, { status: 400 });
    }

    const parsed = orderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order update", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await Order.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const nextStatus = parsed.data.status;
    const currentStatus = existing.status;
    if (nextStatus !== currentStatus) {
      const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
      if (!allowed.includes(nextStatus)) {
        return NextResponse.json(
          { error: `Cannot change order status from ${currentStatus} to ${nextStatus}` },
          { status: 409 }
        );
      }
      if (nextStatus === "cancelled") {
        await restockOrderItems(existing.items as Array<{ productId?: string; size?: string; qty?: number }>);
        invalidate("products:");
        revalidatePath("/shop");
        revalidatePath("/");
      }
    }

    existing.status = nextStatus;
    await existing.save();

    // Auto review request when order is shipped (best-effort, once).
    if (nextStatus === "shipped" && currentStatus !== "shipped" && !(existing as unknown as { reviewRequestSentAt?: Date }).reviewRequestSentAt) {
      try {
        const links = buildReviewLinksForOrder({ _id: String(existing._id), items: existing.items as Array<{ productId?: string; name?: string }> });
        if (links.length > 0) {
          const emailResult = await sendReviewRequestEmailIfPossible({
            email: String((existing as unknown as { email?: string }).email || ""),
            customerName: String(existing.customerName || ""),
            links,
          });
          await sendReviewRequestNtfy({
            orderId: String(existing._id),
            customerName: String(existing.customerName || ""),
            phone: String(existing.phone || ""),
            links,
            emailed: Boolean(emailResult.emailed),
          });
          (existing as unknown as { reviewRequestSentAt?: Date }).reviewRequestSentAt = new Date();
          await existing.save();
        }
      } catch (e) {
        console.error("Review request automation failed:", e);
      }
    }

    return NextResponse.json(existing.toObject());
  } catch (error) {
    console.error("Failed to update order:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
