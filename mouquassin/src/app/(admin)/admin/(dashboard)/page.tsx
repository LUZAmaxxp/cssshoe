"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ORIGIN_BOTTOM_LEFT, popIn } from "@/components/admin/animation";
import { ErrorBlock } from "@/components/admin/AdminStates";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Card } from "@/components/admin/ui/Card";

interface Order {
  _id: string;
  customerName: string;
  totalPrice: number;
  status: string;
  createdAt: string;
}

interface Conversation {
  conversationId: string;
  customerName: string;
  latestMessage: { content: string; createdAt: string } | null;
  unreadCount: number;
}

interface Product {
  name: string;
  likeCount: number;
  stock?: Record<string, number>;
  sizes?: string[];
}

interface DashboardData {
  totalOrders: number;
  totalProducts: number;
  newOrders: number;
  avgOrder: number;
  mostLiked: { name: string; likeCount: number };
  recentOrders: Order[];
  conversations: Conversation[];
  unreadMessages: number;
  oldestUnread: string | null;
  stockOutCount: number | null;
  ordersPerDay: number[];
}

const statusConfig: Record<string, { bg: string; dot: string; text: string; label: string }> = {
  new: { bg: "rgba(13,12,10,0.06)", dot: "bg-charcoal", text: "#0d0c0a", label: "New" },
  contacted: { bg: "rgba(201,168,118,0.20)", dot: "bg-brass", text: "#5a4524", label: "Contacted" },
  confirmed: {
    bg: "rgba(114,47,55,0.12)",
    dot: "bg-burgundy",
    text: "#722f37",
    label: "Confirmed",
  },
  shipped: { bg: "#0d0c0a", dot: "bg-cream", text: "#f2ede6", label: "Shipped" },
  cancelled: {
    bg: "rgba(220,38,38,0.10)",
    dot: "bg-destructive",
    text: "#b91c1c",
    label: "Cancelled",
  },
};

const EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
const subscribeToHydration = () => () => {};
const getHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

function fadeUp(delay: number, reducedMotion: boolean) {
  const transition = {
    duration: reducedMotion ? 0.01 : 0.55,
    ease: EASE,
    delay: reducedMotion ? 0 : delay,
  };
  return {
    initial: reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-100px" },
    transition,
  };
}

function greetingForHour(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function formatWaiting(iso: string | null) {
  if (!iso) return "No unread messages";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diff / 60000));
  if (mins < 60) return `Oldest waiting ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Oldest waiting ${hrs} hr`;
  const days = Math.floor(hrs / 24);
  return `Oldest waiting ${days} day${days === 1 ? "" : "s"}`;
}

function buildOrdersPerDay(orders: Order[], days: number) {
  const counts = Array.from({ length: days }, () => 0);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const order of orders) {
    const d = new Date(order.createdAt);
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.floor((start.getTime() - day.getTime()) / 86400000);
    if (diff >= 0 && diff < days) counts[days - 1 - diff] += 1;
  }
  return counts;
}

function sparklinePoints(values: number[], width: number, height: number, padding = 4) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  return values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * width;
      const y = height - padding - ((v - min) / range) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

async function fetchDashboardData(): Promise<DashboardData> {
  const [productsRes, ordersRes, conversationsRes] = await Promise.all([
    fetch("/api/products?limit=100"),
    fetch("/api/orders"),
    fetch("/api/conversations"),
  ]);
  if (!productsRes.ok || !ordersRes.ok || !conversationsRes.ok) {
    throw new Error("Request failed");
  }
  const [productsData, orders, conversations] = await Promise.all([
    productsRes.json(),
    ordersRes.json(),
    conversationsRes.json(),
  ]);
  const products = (Array.isArray(productsData.products) ? productsData.products : []) as Product[];
  const orderList: Order[] = Array.isArray(orders) ? orders : [];
  const conversationList: Conversation[] = Array.isArray(conversations) ? conversations : [];
  const mostLiked = [...products].sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0))[0];
  const recentOrders = [...orderList]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  const unreadConversations = conversationList.filter((c) => (c.unreadCount || 0) > 0);
  const oldestUnread =
    unreadConversations
      .map((c) => c.latestMessage?.createdAt)
      .filter((v): v is string => Boolean(v))
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0] || null;
  const hasStockData = products.some((p) => p.stock && typeof p.stock === "object");
  const stockOutCount = hasStockData
    ? products.filter((p) => Object.values(p.stock || {}).some((qty) => Number(qty) === 0)).length
    : null;
  const activeOrders = orderList.filter((o) => o.status !== "cancelled");
  const avgOrder = activeOrders.length
    ? Math.round(
        activeOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0) / activeOrders.length
      )
    : 0;

  return {
    totalOrders: orderList.length,
    totalProducts: products.length,
    newOrders: orderList.filter((o) => o.status === "new").length,
    avgOrder,
    mostLiked: { name: mostLiked?.name || "N/A", likeCount: mostLiked?.likeCount || 0 },
    recentOrders,
    conversations: conversationList.slice(0, 3),
    unreadMessages: conversationList.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    oldestUnread,
    stockOutCount,
    ordersPerDay: buildOrdersPerDay(orderList, 30),
  };
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const formatTime = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function DashboardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 rounded-admin-card bg-charcoal/[0.04] animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-admin-card bg-charcoal/[0.04] animate-pulse" />
        ))}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="h-72 rounded-admin-card bg-charcoal/[0.04] animate-pulse lg:col-span-2" />
        <div className="h-72 rounded-admin-card bg-charcoal/[0.04] animate-pulse" />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const hasHydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot
  );
  const reducedMotion = hasHydrated && prefersReducedMotion;
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- set on mount to avoid SSR/client date mismatch
    setToday(new Date());
  }, []);

  const load = () => {
    setLoading(true);
    setError(null);
    fetchDashboardData()
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch(() => setError("Failed to load dashboard metrics"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((result) => {
        if (active) {
          setData(result);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load dashboard metrics");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const needsCards = data
    ? [
        {
          label: "New orders",
          value: String(data.newOrders),
          meta: data.newOrders === 1 ? "Needs a first reply" : "Need a first reply",
          href: "/admin/orders",
        },
        {
          label: "Unread messages",
          value: String(data.unreadMessages),
          meta: formatWaiting(data.oldestUnread),
          href: "/admin/chat",
        },
        ...(data.stockOutCount !== null
          ? [
              {
                label: "Stock to review",
                value: String(data.stockOutCount),
                meta:
                  data.stockOutCount === 1
                    ? "Product has a sold-out size"
                    : "Products have sold-out sizes",
                href: "/admin/products",
              },
            ]
          : []),
      ]
    : [];

  const kpis = data
    ? [
        {
          label: "Orders",
          value: String(data.totalOrders),
          meta: `${data.newOrders} awaiting reply`,
          ink: true,
        },
        {
          label: "Most liked",
          value: data.mostLiked.name,
          meta: `${data.mostLiked.likeCount} likes`,
          ink: false,
        },
        {
          label: "Live products",
          value: String(data.totalProducts),
          meta: "In catalog",
          ink: false,
        },
        {
          label: "Average order",
          value: `${data.avgOrder} DH`,
          meta: "Across active orders",
          ink: false,
        },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title={today ? greetingForHour(today.getHours()) : "Overview"}
        subtitle={today ? formatDate(today) : "How the atelier is doing"}
      />

      {loading && (
        <>
          <span className="sr-only" role="status">
            Loading dashboard...
          </span>
          <DashboardSkeleton />
        </>
      )}

      {error && !loading && <ErrorBlock message={error} onRetry={load} />}

      {data && !loading && !error && (
        <>
          <div className="mb-5">
            <p className="mb-3 text-sm text-admin-muted">Needs you today</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {needsCards.map((card, i) => (
                <motion.div key={card.label} {...fadeUp(0.04 * (i + 1), reducedMotion)}>
                  <Link href={card.href} className="block">
                    <Card className="lift p-5">
                      <p className="text-sm text-admin-muted">{card.label}</p>
                      <p className="mt-3 font-heading text-4xl text-charcoal">{card.value}</p>
                      <p className="mt-2 text-sm text-admin-muted">{card.meta}</p>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi, i) => (
              <motion.div key={kpi.label} {...fadeUp(0.07 * (i + 1), reducedMotion)}>
                <Card variant={kpi.ink ? "ink" : "default"} className="lift p-6">
                  <div className="flex items-start justify-between gap-3">
                    <p
                      className={`text-[11px] tracking-[0.15em] uppercase ${kpi.ink ? "text-brass" : "text-brass-dark"}`}
                    >
                      {kpi.label}
                    </p>
                    {kpi.ink && data.ordersPerDay.some((v) => v > 0) && (
                      <svg
                        width="96"
                        height="36"
                        viewBox="0 0 96 36"
                        aria-hidden="true"
                        className="shrink-0"
                      >
                        <polyline
                          points={sparklinePoints(data.ordersPerDay, 96, 36)}
                          fill="none"
                          stroke="#c9a876"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                  <motion.p
                    {...popIn(0.12 + 0.07 * i)}
                    style={{ transformOrigin: ORIGIN_BOTTOM_LEFT }}
                    className={`mt-3 truncate text-3xl font-medium ${kpi.ink ? "text-brass" : "text-charcoal"}`}
                  >
                    {kpi.value}
                  </motion.p>
                  <p
                    className={`admin-late mt-2 text-xs ${kpi.ink ? "text-cream/70" : "text-admin-muted"}`}
                  >
                    {kpi.meta}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
            <motion.div className="lg:col-span-2" {...fadeUp(0.34, reducedMotion)}>
              <Card className="lift p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-medium text-charcoal">Recent orders</h2>
                  <Link
                    href="/admin/orders"
                    className="group relative inline-flex items-center gap-1 text-sm text-admin-muted transition-colors hover:text-brass-dark after:absolute after:-inset-x-2 after:-inset-y-[14px] after:content-['']"
                  >
                    View all
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                {data.recentOrders.length === 0 ? (
                  <p className="py-6 text-sm text-admin-muted">No orders yet</p>
                ) : (
                  data.recentOrders.map((order) => {
                    const sc = statusConfig[order.status] || statusConfig.new;
                    return (
                      <div
                        key={order._id}
                        className="flex items-center gap-3 border-b border-border/40 py-3 first:pt-0 last:border-0 last:pb-0"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal/[0.06] text-[11px] font-medium text-admin-muted">
                          {getInitials(order.customerName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-charcoal">
                            {order.customerName}
                          </p>
                          <p className="mt-0.5 text-xs text-admin-muted">
                            {formatTime(order.createdAt)}
                          </p>
                        </div>
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                          style={{ color: sc.text, backgroundColor: sc.bg }}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                          {sc.label}
                        </span>
                        <span className="shrink-0 text-sm font-medium text-charcoal">
                          {order.totalPrice} DH
                        </span>
                      </div>
                    );
                  })
                )}
              </Card>
            </motion.div>

            <motion.div {...fadeUp(0.42, reducedMotion)}>
              <Card className="lift p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-medium text-charcoal">Messages</h2>
                  <Link
                    href="/admin/chat"
                    className="group relative inline-flex items-center gap-1 text-sm text-admin-muted transition-colors hover:text-brass-dark after:absolute after:-inset-x-2 after:-inset-y-[14px] after:content-['']"
                  >
                    Open
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                {data.conversations.length === 0 ? (
                  <p className="py-6 text-sm text-admin-muted">No messages yet</p>
                ) : (
                  data.conversations.map((conv) => (
                    <div
                      key={conv.conversationId}
                      className="flex items-center gap-3 border-b border-border/40 py-3 first:pt-0 last:border-0 last:pb-0"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal/[0.06] text-[11px] font-medium text-admin-muted">
                        {getInitials(conv.customerName || "?")}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-charcoal">
                            {conv.customerName || "Unknown"}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-burgundy"
                              aria-label={`${conv.unreadCount} unread messages`}
                            />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-admin-muted">
                          {conv.latestMessage?.content || "No messages yet"}
                        </p>
                      </div>
                      {conv.latestMessage && (
                        <span className="shrink-0 text-[10px] text-admin-muted">
                          {formatTime(conv.latestMessage.createdAt)}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </Card>
            </motion.div>
          </div>
        </>
      )}
    </div>
  );
}
