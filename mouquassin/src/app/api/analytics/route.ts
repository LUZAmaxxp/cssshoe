import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import AnalyticsEvent from "@/models/AnalyticsEvent";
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

    const [daily, totals] = await Promise.all([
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
    ]);

    const totalsByType: Record<string, number> = {};
    for (const row of totals) totalsByType[row._id] = row.count;

    return NextResponse.json({
      dailyViews: daily.map((row) => ({ date: row._id, count: row.count })),
      totals: {
        product_view: totalsByType.product_view ?? 0,
        wishlist_add: totalsByType.wishlist_add ?? 0,
        // legacy name counts toward orders
        order_placed:
          (totalsByType.order_placed ?? 0) + (totalsByType.whatsapp_redirect ?? 0),
      },
      days: DAYS,
    });
  } catch (error) {
    console.error("Failed to fetch analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
