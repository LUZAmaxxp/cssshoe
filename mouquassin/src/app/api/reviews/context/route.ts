import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { verifyReviewToken } from "@/lib/review-token";
import { getClientIp, rateLimiters } from "@/lib/rate-limit";
import { buildSuggestedName, deriveReviewSize } from "@/lib/review-utils";

const INVALID_LINK = "Invalid or expired review link";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.orders(ip);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const token = request.nextUrl.searchParams.get("token") || "";
  const verified = verifyReviewToken(token);
  if (!verified) return NextResponse.json({ error: INVALID_LINK }, { status: 400 });

  try {
    await connectToDatabase();
    const order = await Order.findById(verified.orderId).lean();
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.status === "cancelled") {
      return NextResponse.json({ error: "Order not eligible" }, { status: 400 });
    }

    const item = (order.items || []).find(
      (it) => String(it.productId) === String(verified.productId)
    );
    if (!item) return NextResponse.json({ error: "Product not found in order" }, { status: 400 });

    const product = await Product.findById(verified.productId)
      .select("name slug coverImage images")
      .lean();

    const productImage = product?.coverImage || product?.images?.[0] || "";
    const productUrl = product?.slug ? `/shop/${product.slug}` : "/shop";
    const orderedAt =
      order.createdAt instanceof Date
        ? order.createdAt.toISOString()
        : order.createdAt
          ? new Date(order.createdAt).toISOString()
          : "";

    return NextResponse.json(
      {
        productName: product?.name || item.name || "",
        productImage,
        productUrl,
        size:
          deriveReviewSize(
            order.items as Array<{ productId?: unknown; size?: unknown }>,
            verified.productId
          ) || null,
        orderedAt,
        suggestedName: buildSuggestedName(String(order.customerName || "")),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Review context failed:", error);
    return NextResponse.json({ error: "Failed to load review context" }, { status: 500 });
  }
}
