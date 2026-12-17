import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Order from "@/models/Order";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import Product from "@/models/Product";
import { orderSchema } from "@/lib/validations/order";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { sendOrderConfirmationEmail, sendAdminOrderEmail } from "@/lib/email";
import { sendOrderNotification } from "@/lib/notify";
import { requireAdmin } from "@/lib/api-auth";
import { invalidate } from "@/lib/cache";

const MAX_QTY_PER_ITEM = 50;

type Reservation = { productId: string; size: string; qty: number };

/** Best-effort stock release after a failed order (order create or later reservation). */
async function releaseReservations(reservations: Reservation[]): Promise<void> {
  for (const r of reservations) {
    try {
      await Product.updateOne(
        { _id: r.productId },
        { $inc: { [`stock.${r.size}`]: r.qty } }
      );
    } catch (err) {
      console.error("Failed to release stock reservation:", err);
    }
  }
}

export async function GET(request: NextRequest) {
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
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(orders);
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const result = rateLimiters.orders(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: getRateLimitHeaders(result, 10) }
    );
  }

  try {
    await connectToDatabase();
    const body = await request.json();

    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const items = parsed.data.items;
    if (items.some((item) => item.qty > MAX_QTY_PER_ITEM)) {
      return NextResponse.json(
        { error: "Quantity per item exceeds the allowed maximum" },
        { status: 400 }
      );
    }

    // Server-side pricing: never trust client-sent prices
    const productIds = [...new Set(items.map((item) => item.productId))];
    const products = await Product.find({
      _id: { $in: productIds },
      isArchived: false,
    })
      .select("name price stock")
      .lean();

    const priceById = new Map(
      products.map((p) => [p._id.toString(), { name: p.name, price: p.price }])
    );
    const stockById = new Map(
      products.map((p) => [
        p._id.toString(),
        p.stock as unknown as Record<string, number> | undefined,
      ])
    );

    const pricedItems = items.map((item) => {
      const product = priceById.get(item.productId);
      if (!product) {
        throw new Error(`UNKNOWN_PRODUCT:${item.productId}`);
      }
      return {
        productId: item.productId,
        name: product.name,
        price: product.price,
        qty: item.qty,
        size: item.size,
      };
    });

    // Inventory check (read): untracked products, size-less items and
    // "One Size" are never stock-managed.
    for (const item of pricedItems) {
      const stock = stockById.get(item.productId);
      if (!stock || !item.size || item.size === "One Size") continue;
      const available = stock[item.size];
      if (typeof available !== "number" || available < item.qty) {
        throw new Error(`OUT_OF_STOCK:${item.name}`);
      }
    }

    const totalPrice = pricedItems.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    // Reserve atomically: conditional $inc only matches while stock suffices,
    // closing the race between the check above and another concurrent order.
    const reservations: Reservation[] = [];
    try {
      for (const item of pricedItems) {
        const stock = stockById.get(item.productId);
        if (!stock || !item.size || item.size === "One Size") continue;
        const result = await Product.updateOne(
          { _id: item.productId, [`stock.${item.size}`]: { $gte: item.qty } },
          { $inc: { [`stock.${item.size}`]: -item.qty } }
        );
        if (result.matchedCount === 0) {
          throw new Error(`OUT_OF_STOCK:${item.name}`);
        }
        reservations.push({
          productId: item.productId,
          size: item.size,
          qty: item.qty,
        });
      }
    } catch (err) {
      await releaseReservations(reservations);
      throw err;
    }

    // Stock changed — drop catalog caches so PDP/shop reflect it at once.
    invalidate("products:");

    let order;
    try {
      order = await Order.create({
        customerName: parsed.data.customerName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        deliveryLocation: parsed.data.deliveryLocation,
        items: pricedItems,
        totalPrice,
      });
    } catch (err) {
      await releaseReservations(reservations);
      throw err;
    }

    // Send confirmation email to customer (fire-and-forget, only if email provided)
    if (order.email) {
      sendOrderConfirmationEmail({
        customerName: order.customerName,
        email: order.email,
        phone: order.phone,
        items: order.items,
        totalPrice: order.totalPrice,
        deliveryLocation: order.deliveryLocation,
      }).catch((err) => console.error("Customer email failed:", err));
    }

    // Send notification email to admin (fire-and-forget)
    sendAdminOrderEmail({
      _id: order._id.toString(),
      customerName: order.customerName,
      email: order.email,
      phone: order.phone,
      items: order.items.map((item: { name: string; price: number; qty: number }) => ({
        name: item.name,
        price: item.price,
        qty: item.qty,
      })),
      totalPrice: order.totalPrice,
      deliveryLocation: order.deliveryLocation,
    }).catch((err) => console.error("Admin email failed:", err));

    // Send push notification to admin via ntfy.sh (fire-and-forget)
    sendOrderNotification({
      _id: order._id.toString(),
      customerName: order.customerName,
      phone: order.phone,
      items: order.items.map((item: { name: string; price: number; qty: number }) => ({
        name: item.name,
        price: item.price,
        qty: item.qty,
      })),
      totalPrice: order.totalPrice,
      deliveryLocation: order.deliveryLocation,
    })
      .then(() =>
        console.log(
          "ntfy.sh notification completed for order:",
          order._id.toString()
        )
      )
      .catch((err) => console.error("ntfy.sh notification failed:", err));

    await AnalyticsEvent.create({
      type: "order_placed",
      meta: {
        orderId: order._id.toString(),
        totalPrice: order.totalPrice,
        itemCount: order.items.length,
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("UNKNOWN_PRODUCT:")) {
      return NextResponse.json(
        {
          error: "One or more products in your cart are no longer available",
          code: "UNKNOWN_PRODUCT",
        },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message.startsWith("OUT_OF_STOCK:")) {
      const name = error.message.slice("OUT_OF_STOCK:".length);
      return NextResponse.json(
        {
          error: `${name} is out of stock in the selected size`,
          code: "OUT_OF_STOCK",
        },
        { status: 409 }
      );
    }
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
