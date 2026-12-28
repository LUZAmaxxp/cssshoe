"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, Eye, Heart, Package, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Segmented } from "@/components/admin/ui/Segmented";
import { staggerDelay } from "@/components/admin/animation";

interface Product {
  _id: string;
  name: string;
  viewCount: number;
  likeCount: number;
}

interface Order {
  _id: string;
  totalPrice: number;
  status: string;
  createdAt: string;
}

interface EventStats {
  dailyViews: { date: string; count: number }[];
  totals: {
    product_view: number;
    wishlist_add: number;
    order_placed: number;
    page_view?: number;
    page_duration?: number;
  };
  days: number;
  topReferrers?: { host: string; count: number }[];
  topPages?: { path: string; count: number }[];
  longestPages?: { path: string; avgDurationMs: number; samples: number }[];
  mostViewedProducts?: { productId: string; name: string; count: number }[];
  mostPurchasedProducts?: { productId: string; name: string; qty: number; revenue: number }[];
}

type Metric = "views" | "likes";
type Range = "14" | "28";

function buildDailySeries(daily: EventStats["dailyViews"], days: number) {
  const byDate = new Map(daily.map((item) => [item.date, item.count]));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.now() - (days - index - 1) * 86_400_000).toISOString().slice(0, 10);
    return { date, count: byDate.get(date) ?? 0 };
  });
}

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

function prettyPath(path: string) {
  if (!path || path === "/") return "Home";
  return path;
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
  const [metric, setMetric] = useState<Metric>("views");
  const [range, setRange] = useState<Range>("14");

  const load = () => {
    setLoading(true);
    setError(null);
    fetchAnalyticsData()
      .then(({ products: nextProducts, orders: nextOrders, events: nextEvents }) => {
        setProducts(nextProducts);
        setOrders(nextOrders);
        setEvents(nextEvents);
      })
      .catch(() => setError("Failed to load analytics"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchAnalyticsData()
      .then(({ products: nextProducts, orders: nextOrders, events: nextEvents }) => {
        if (!active) return;
        setProducts(nextProducts);
        setOrders(nextOrders);
        setEvents(nextEvents);
      })
      .catch(() => {
        if (active) setError("Failed to load analytics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const days = Number(range);
  const dailyViews = useMemo(
    () => (events ? buildDailySeries(events.dailyViews, days) : []),
    [days, events]
  );
  const previousViews = useMemo(
    () => (events && days === 14 ? buildDailySeries(events.dailyViews, 28).slice(0, 14) : []),
    [days, events]
  );
  const topProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) =>
          metric === "views"
            ? (b.viewCount || 0) - (a.viewCount || 0)
            : (b.likeCount || 0) - (a.likeCount || 0)
        )
        .slice(0, 6),
    [metric, products]
  );

  if (loading) return <LoadingBlock label="Loading analytics..." />;
  if (error || !events) {
    return <ErrorBlock message={error || "Analytics data is unavailable"} onRetry={load} />;
  }

  const totalViews = products.reduce((sum, product) => sum + (product.viewCount || 0), 0);
  const totalLikes = products.reduce((sum, product) => sum + (product.likeCount || 0), 0);
  const totalRevenue = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + (order.totalPrice || 0), 0);
  const currentMax = Math.max(...dailyViews.map((item) => item.count), 1);
  const comparisonMax = Math.max(currentMax, ...previousViews.map((item) => item.count), 1);
  const barMax = Math.max(
    ...topProducts.map((product) =>
      metric === "views" ? product.viewCount || 0 : product.likeCount || 0
    ),
    1
  );

  const currentPath = linePath(
    dailyViews.map((item) => item.count),
    comparisonMax
  );
  const previousPath = linePath(
    previousViews.map((item) => item.count),
    comparisonMax
  );
  const areaPath = `${currentPath} L 1000 220 L 0 220 Z`;

  const topReferrers = events.topReferrers || [];
  const topPages = events.topPages || [];
  const longestPages = events.longestPages || [];
  const mostPurchased = events.mostPurchasedProducts || [];
  const mostViewedEvents = events.mostViewedProducts || [];
  const pageViews30d = events.totals.page_view ?? 0;

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Overview of your store performance" />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          options={[
            { value: "views", label: "Most Viewed" },
            { value: "likes", label: "Most Liked" },
          ]}
          value={metric}
          onChange={setMetric}
          ariaLabel="Select product metric"
        />
        <Segmented
          options={[
            { value: "14", label: "2 weeks" },
            { value: "28", label: "4 weeks" },
          ]}
          value={range}
          onChange={setRange}
          ariaLabel="Select chart range"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Total Views", value: totalViews, icon: Eye },
          { label: "Page Views (30d)", value: pageViews30d, icon: Users },
          { label: "Total Likes", value: totalLikes, icon: Heart },
          { label: "Revenue", value: `${totalRevenue} DH`, icon: TrendingUp },
          { label: "Orders", value: orders.length, icon: Package },
        ].map((stat, index) => (
          <Card
            key={stat.label}
            className={`admin-arc lift p-5 ${index === 0 ? "bg-charcoal text-cream" : ""}`}
            style={staggerDelay(index)}
          >
            <stat.icon
              className={`mb-4 h-4 w-4 ${index === 0 ? "text-brass" : "text-brass-ink"}`}
              aria-hidden="true"
            />
            <p className={`text-[11px] ${index === 0 ? "text-brass" : "text-brass-ink"}`}>
              {stat.label}
            </p>
            <p
              className={`mt-2 text-3xl font-medium ${index === 0 ? "text-brass" : "text-charcoal"}`}
            >
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(4, 45)}>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-charcoal">Daily product views</h2>
              <p className="mt-1 text-xs text-admin-muted">Last {days} days</p>
            </div>
            <p className="text-xs text-admin-muted">{events.totals.product_view} tracked views</p>
          </div>
          <div
            role="img"
            aria-label={`Daily product views over the last ${days} days, peaking at ${currentMax} views per day`}
            className="w-full"
          >
            <svg
              viewBox="0 0 1000 220"
              preserveAspectRatio="none"
              className="h-52 w-full overflow-visible"
            >
              <path d={areaPath} fill="rgba(114,47,55,0.10)" className="admin-late" />
              {previousPath && (
                <path
                  d={previousPath}
                  fill="none"
                  stroke="var(--chart-2)"
                  strokeWidth="3"
                  strokeDasharray="9 8"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.7"
                />
              )}
              <path
                d={currentPath}
                fill="none"
                stroke="var(--chart-1)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                className="admin-draw"
              />
            </svg>
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-admin-muted tabular-nums">
            <span>{dailyViews[0]?.date}</span>
            <span>{dailyViews[dailyViews.length - 1]?.date}</span>
          </div>
          {previousPath && (
            <p className="mt-3 text-xs text-admin-muted">Dashed line: previous 2 weeks</p>
          )}
        </Card>

        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(5, 45)}>
          <div className="mb-5">
            <h2 className="text-sm font-medium text-charcoal">
              {metric === "views" ? "Most viewed products" : "Most liked products"}
            </h2>
            <p className="mt-1 text-xs text-admin-muted">Top products by lifetime total</p>
          </div>
          {topProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No data yet</p>
          ) : (
            <div className="space-y-4">
              {topProducts.map((product, index) => {
                const value = metric === "views" ? product.viewCount || 0 : product.likeCount || 0;
                return (
                  <div key={product._id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm text-charcoal">{product.name}</span>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-charcoal">
                        {value}
                      </span>
                    </div>
                    <div
                      role="img"
                      tabIndex={0}
                      aria-label={`${product.name}: ${value} ${metric}`}
                      className="h-2 overflow-hidden rounded-full bg-muted"
                      title={`${product.name}: ${value} ${metric}`}
                    >
                      <div
                        className={`h-full origin-left rounded-full ${index === 0 ? "bg-burgundy" : "bg-brass/85"} admin-chart-bar`}
                        style={{ transform: "scaleX(1)", width: `${(value / barMax) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(6, 45)}>
          <div className="mb-5 flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-brass-ink" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-medium text-charcoal">Most purchased products</h2>
              <p className="mt-1 text-xs text-admin-muted">
                By quantity sold (excluding cancelled orders)
              </p>
            </div>
          </div>
          {mostPurchased.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No purchases yet</p>
          ) : (
            <div className="space-y-3">
              {mostPurchased.map((p, index) => {
                const max = Math.max(...mostPurchased.map((x) => x.qty), 1);
                return (
                  <div key={p.productId + index}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm text-charcoal">{p.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-admin-muted">
                        {p.qty} sold � {p.revenue} DH
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full origin-left rounded-full ${index === 0 ? "bg-burgundy" : "bg-brass/85"}`}
                        style={{ width: `${(p.qty / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(7, 45)}>
          <div className="mb-5">
            <h2 className="text-sm font-medium text-charcoal">
              Most viewed products (last 30 days)
            </h2>
            <p className="mt-1 text-xs text-admin-muted">From tracked product view events</p>
          </div>
          {mostViewedEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No tracked views yet</p>
          ) : (
            <div className="space-y-3">
              {mostViewedEvents.map((p, index) => {
                const max = Math.max(...mostViewedEvents.map((x) => x.count), 1);
                return (
                  <div key={p.productId + index}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm text-charcoal">{p.name}</span>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-charcoal">
                        {p.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full origin-left rounded-full ${index === 0 ? "bg-burgundy" : "bg-brass/85"}`}
                        style={{ width: `${(p.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(8, 45)}>
          <div className="mb-5 flex items-center gap-2">
            <Users className="h-4 w-4 text-brass-ink" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-medium text-charcoal">Traffic sources</h2>
              <p className="mt-1 text-xs text-admin-muted">
                Where visitors came from (last 30 days)
              </p>
            </div>
          </div>
          {topReferrers.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No referrer data yet</p>
          ) : (
            <div className="space-y-3">
              {topReferrers.map((r) => {
                const max = Math.max(...topReferrers.map((x) => x.count), 1);
                return (
                  <div key={r.host}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm text-charcoal">{r.host}</span>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-charcoal">
                        {r.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full origin-left rounded-full bg-brass/85"
                        style={{ width: `${(r.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(9, 45)}>
          <div className="mb-5">
            <h2 className="text-sm font-medium text-charcoal">Top pages</h2>
            <p className="mt-1 text-xs text-admin-muted">Most visited pages (last 30 days)</p>
          </div>
          {topPages.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No page data yet</p>
          ) : (
            <div className="space-y-3">
              {topPages.map((p) => {
                const max = Math.max(...topPages.map((x) => x.count), 1);
                return (
                  <div key={p.path}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate text-sm text-charcoal" title={p.path}>
                        {prettyPath(p.path)}
                      </span>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-charcoal">
                        {p.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full origin-left rounded-full bg-burgundy/80"
                        style={{ width: `${(p.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="admin-rise lift p-5 sm:p-6" style={staggerDelay(10, 45)}>
          <div className="mb-5 flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-brass-ink" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-medium text-charcoal">Longest time on page</h2>
              <p className="mt-1 text-xs text-admin-muted">Average active time (last 30 days)</p>
            </div>
          </div>
          {longestPages.length === 0 ? (
            <p className="py-8 text-center text-sm text-admin-muted">No time-on-page data yet</p>
          ) : (
            <div className="space-y-3">
              {longestPages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between gap-3 border-b border-border/50 pb-2 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-charcoal" title={p.path}>
                      {prettyPath(p.path)}
                    </p>
                    <p className="text-[11px] text-admin-muted">{p.samples} samples</p>
                  </div>
                  <span className="shrink-0 text-sm font-medium tabular-nums text-charcoal">
                    {formatDuration(p.avgDurationMs)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="admin-rise lift mt-5 p-5 sm:p-6" style={staggerDelay(11, 45)}>
        <h2 className="text-sm font-medium text-charcoal">Tracked activity</h2>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-admin-muted">
          <span>{events.totals.product_view} product views</span>
          <span>{pageViews30d} page views</span>
          <span>{events.totals.wishlist_add} wishlist adds</span>
          <span>{events.totals.order_placed} orders tracked</span>
        </div>
        <p className="mt-3 text-xs text-admin-muted">
          Source/time-on-page data starts collecting after this update is deployed.
        </p>
      </Card>
    </div>
  );
}

function linePath(values: number[], max: number) {
  if (values.length === 0) return "";
  const points = values.map((value, index) => {
    const x = values.length === 1 ? 500 : (index / (values.length - 1)) * 1000;
    const y = 210 - (value / max) * 190;
    return `${index === 0 ? "M" : "L"} ${x} ${y}`;
  });
  return points.join(" ");
}
