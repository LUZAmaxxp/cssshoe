"use client";

import { useEffect, useState } from "react";
import { Eye, Heart, TrendingUp, Package } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";

interface Product {
  _id: string;
  name: string;
  viewCount: number;
  likeCount: number;
  price: number;
}

interface Order {
  _id: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  items: { name: string; qty: number }[];
}

interface EventStats {
  dailyViews: { date: string; count: number }[];
  totals: { product_view: number; wishlist_add: number; order_placed: number };
  days: number;
}

/** Zero-fill the last N days (UTC, matching the API's $dateToString). */
function buildDailySeries(
  daily: { date: string; count: number }[],
  days: number
): { date: string; count: number }[] {
  const byDate = new Map(daily.map((d) => [d.date, d.count]));
  const out: { date: string; count: number }[] = [];
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date: key, count: byDate.get(key) ?? 0 });
  }
  return out;
}

async function fetchAnalyticsData(): Promise<{
  products: Product[];
  orders: Order[];
  events: EventStats;
}> {
  const [productsRes, ordersRes, eventsRes] = await Promise.all([
    fetch("/api/products?limit=100"),
    fetch("/api/orders"),
    fetch("/api/analytics"),
  ]);
  if (!productsRes.ok || !ordersRes.ok || !eventsRes.ok) {
    throw new Error("Request failed");
  }
  const [productsData, ordersData, eventsData] = await Promise.all([
    productsRes.json(),
    ordersRes.json(),
    eventsRes.json(),
  ]);
  if (!Array.isArray(productsData.products) || !Array.isArray(ordersData)) {
    throw new Error("Invalid payload");
  }
  if (!Array.isArray(eventsData.dailyViews) || !eventsData.totals) {
    throw new Error("Invalid payload");
  }
  return {
    products: productsData.products,
    orders: ordersData,
    events: eventsData as EventStats,
  };
}

export default function AnalyticsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [events, setEvents] = useState<EventStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAnalyticsData()
      .then((data) => {
        if (active) {
          setProducts(data.products);
          setOrders(data.orders);
          setEvents(data.events);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load analytics");
      })
      .then(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const retryLoad = () => {
    setLoading(true);
    setError(null);
    fetchAnalyticsData()
      .then((data) => {
        setProducts(data.products);
        setOrders(data.orders);
        setEvents(data.events);
        setError(null);
      })
      .catch(() => setError("Failed to load analytics"))
      .finally(() => setLoading(false));
  };

  if (loading) {
    return <LoadingBlock label="Loading analytics..." />;
  }

  if (error) {
    return <ErrorBlock message={error} onRetry={retryLoad} />;
  }

  const topViewed = [...products].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0)).slice(0, 5);
  const topLiked = [...products].sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0)).slice(0, 5);
  const maxViews = Math.max(...topViewed.map((p) => p.viewCount || 0), 1);
  const maxLikes = Math.max(...topLiked.map((p) => p.likeCount || 0), 1);

  const totalViews = products.reduce((sum, p) => sum + (p.viewCount || 0), 0);
  const totalLikes = products.reduce((sum, p) => sum + (p.likeCount || 0), 0);
  const totalRevenue = orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const totalOrders = orders.length;

  const recentOrders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  const viewSeries = events ? buildDailySeries(events.dailyViews, events.days) : [];
  const maxDailyViews = Math.max(...viewSeries.map((d) => d.count), 1);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-charcoal">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Overview of your store performance</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Views", value: totalViews, icon: Eye, color: "text-blue-600", bg: "bg-blue-50" },
          { label: "Total Likes", value: totalLikes, icon: Heart, color: "text-rose-600", bg: "bg-rose-50" },
          { label: "Revenue", value: `${totalRevenue} DH`, icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
          { label: "Orders", value: totalOrders, icon: Package, color: "text-purple-600", bg: "bg-purple-50" },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-border p-4">
            <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className="text-[11px] tracking-wider uppercase text-muted-foreground mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-charcoal">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Daily product views (from AnalyticsEvent) */}
      {events && (
        <div className="bg-white rounded-xl border border-border p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <h2 className="text-sm font-semibold text-charcoal">
              Product Views — Last {events.days} Days
            </h2>
            <div className="flex gap-3 text-[11px] text-muted-foreground">
              <span>{events.totals.product_view} views</span>
              <span>{events.totals.wishlist_add} wishlist adds</span>
              <span>{events.totals.order_placed} orders tracked</span>
            </div>
          </div>
          <div className="flex items-end gap-[3px] h-32" role="img" aria-label="Daily product views chart">
            {viewSeries.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} view${day.count === 1 ? "" : "s"}`}
                className={`flex-1 rounded-t transition-all duration-500 ${
                  day.count > 0 ? "bg-charcoal" : "bg-muted"
                }`}
                style={{
                  height: `${Math.max((day.count / maxDailyViews) * 100, day.count > 0 ? 6 : 2)}%`,
                }}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-muted-foreground tabular-nums">
            <span>{viewSeries[0]?.date ?? ""}</span>
            <span>{viewSeries[viewSeries.length - 1]?.date ?? ""}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Viewed */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h2 className="text-sm font-semibold text-charcoal mb-4">Most Viewed Products</h2>
          {topViewed.length > 0 ? (
            <div className="space-y-4">
              {topViewed.map((p, i) => (
                <div key={p._id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-medium text-muted-foreground w-4">{i + 1}</span>
                      <span className="text-sm truncate">{p.name}</span>
                    </div>
                    <span className="text-sm font-medium tabular-nums shrink-0 ml-2">{p.viewCount}</span>
                  </div>
                  <div className="w-full bg-muted/50 rounded-full h-1.5 ml-6">
                    <div
                      className="bg-charcoal h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${(p.viewCount / maxViews) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>
          )}
        </div>

        {/* Most Liked */}
        <div className="bg-white rounded-xl border border-border p-6">
          <h2 className="text-sm font-semibold text-charcoal mb-4">Most Liked Products</h2>
          {topLiked.length > 0 ? (
            <div className="space-y-4">
              {topLiked.map((p, i) => (
                <div key={p._id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-medium text-muted-foreground w-4">{i + 1}</span>
                      <span className="text-sm truncate">{p.name}</span>
                    </div>
                    <span className="text-sm font-medium tabular-nums shrink-0 ml-2">{p.likeCount}</span>
                  </div>
                  <div className="w-full bg-muted/50 rounded-full h-1.5 ml-6">
                    <div
                      className="bg-brass h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${(p.likeCount / maxLikes) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-xl border border-border p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-charcoal mb-4">Recent Orders</h2>
          {recentOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left text-[10px] tracking-wider uppercase text-muted-foreground font-medium pb-2">Order</th>
                    <th className="text-left text-[10px] tracking-wider uppercase text-muted-foreground font-medium pb-2">Items</th>
                    <th className="text-left text-[10px] tracking-wider uppercase text-muted-foreground font-medium pb-2">Total</th>
                    <th className="text-left text-[10px] tracking-wider uppercase text-muted-foreground font-medium pb-2">Status</th>
                    <th className="text-left text-[10px] tracking-wider uppercase text-muted-foreground font-medium pb-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => {
                    const sc = statusConfig[order.status] || statusConfig.new;
                    return (
                      <tr key={order._id} className="border-b border-border/30 last:border-0">
                        <td className="py-3 text-sm font-medium">{order._id.slice(-6).toUpperCase()}</td>
                        <td className="py-3 text-sm text-muted-foreground">{order.items.length} item(s)</td>
                        <td className="py-3 text-sm font-medium">{order.totalPrice} DH</td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${sc.bg} ${sc.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                            {order.status}
                          </span>
                        </td>
                        <td className="py-3 text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No orders yet</p>
          )}
        </div>
      </div>
    </div>
  );
}

const statusConfig: Record<string, { bg: string; dot: string; text: string }> = {
  new: { bg: "bg-blue-50", dot: "bg-blue-500", text: "text-blue-700" },
  contacted: { bg: "bg-amber-50", dot: "bg-amber-500", text: "text-amber-700" },
  confirmed: { bg: "bg-green-50", dot: "bg-green-500", text: "text-green-700" },
  shipped: { bg: "bg-purple-50", dot: "bg-purple-500", text: "text-purple-700" },
  cancelled: { bg: "bg-red-50", dot: "bg-red-500", text: "text-red-700" },
};
