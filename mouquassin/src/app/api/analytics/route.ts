import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import type { NextRequest } from "next/server";

const DAYS = 30;

export async function GET(request: NextRequest) {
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

    const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);

    const [daily, totals, topReferrers, topPages, longestPages, viewedProducts, purchasedProducts] = await Promise.all([
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $match: { type: "product_view", createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $match: { type: "page_view", createdAt: { $gte: since }, "meta.referrerHost": { $exists: true, $nin: [null, ""] } } },
        { $group: { _id: "$meta.referrerHost", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $match: { type: "page_view", createdAt: { $gte: since }, "meta.path": { $exists: true, $nin: [null, ""] } } },
        { $group: { _id: "$meta.path", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; avgDurationMs: number; samples: number }>([
        { $match: { type: "page_duration", createdAt: { $gte: since }, "meta.path": { $exists: true, $nin: [null, ""] }, "meta.durationMs": { $gt: 0 } } },
        {
          $group: {
            _id: "$meta.path",
            avgDurationMs: { $avg: "$meta.durationMs" },
            samples: { $sum: 1 },
          },
        },
        { $match: { samples: { $gte: 2 } } },
        { $sort: { avgDurationMs: -1 } },
        { $limit: 8 },
      ]),
      AnalyticsEvent.aggregate<{ _id: string; count: number }>([
        { $match: { type: "product_view", createdAt: { $gte: since }, productId: { $exists: true, $nin: [null, ""] } } },
        { $group: { _id: "$productId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Order.aggregate<{ _id: string; name: string; qty: number; revenue: number }>([
        { $match: { status: { $ne: "cancelled" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: { $ifNull: ["$items.productId", "$items.name"] },
            name: { $first: "$items.name" },
            qty: { $sum: { $ifNull: ["$items.qty", 0] } },
            revenue: { $sum: { $multiply: [{ $ifNull: ["$items.price", 0] }, { $ifNull: ["$items.qty", 0] }] } },
          },
        },
        { $sort: { qty: -1 } },
        { $limit: 8 },
      ]),
    ]);

    const totalsByType: Record<string, number> = {};
    for (const row of totals) totalsByType[row._id] = row.count;

    // resolve product names for viewed products
    const viewedIds = viewedProducts.map((p) => p._id);
    const nameDocs = viewedIds.length > 0
      ? await Product.find({ _id: { $in: viewedIds } }).select("_id name").lean()
      : [];
    const nameMap = new Map(nameDocs.map((p: { _id: unknown; name: string }) => [String(p._id), p.name]));

    return NextResponse.json({
      dailyViews: daily.map((row) => ({ date: row._id, count: row.count })),
      totals: {
        product_view: totalsByType.product_view ?? 0,
        wishlist_add: totalsByType.wishlist_add ?? 0,
        page_view: totalsByType.page_view ?? 0,
        page_duration: totalsByType.page_duration ?? 0,
        order_placed:
          (totalsByType.order_placed ?? 0) + (totalsByType.whatsapp_redirect ?? 0),
      },
      days: DAYS,
      topReferrers: topReferrers.map((r) => ({ host: r._id, count: r.count })),
      topPages: topPages.map((p) => ({ path: p._id, count: p.count })),
      longestPages: longestPages.map((p) => ({
        path: p._id,
        avgDurationMs: Math.round(p.avgDurationMs),
        samples: p.samples,
      })),
      mostViewedProducts: viewedProducts.map((p) => ({
        productId: p._id,
        name: nameMap.get(p._id) || p._id,
        count: p.count,
      })),
      mostPurchasedProducts: purchasedProducts.map((p) => ({
        productId: String(p._id),
        name: p.name || String(p._id),
        qty: p.qty,
        revenue: p.revenue,
      })),
    });
  } catch (error) {
    console.error("Failed to fetch analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
