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

interface DashboardData {
  totalOrders: number;
  totalProducts: number;
  newOrders: number;
  mostLiked: { name: string; likeCount: number };
  recentOrders: Order[];
  conversations: Conversation[];
}

const statusConfig: Record<string, { bg: string; dot: string; text: string }> = {
  new: { bg: "rgba(13,12,10,0.06)", dot: "bg-charcoal", text: "#0d0c0a" },
  contacted: { bg: "rgba(201,168,118,0.20)", dot: "bg-brass", text: "#7d6238" },
  confirmed: { bg: "rgba(114,47,55,0.12)", dot: "bg-burgundy", text: "#722f37" },
  shipped: { bg: "#0d0c0a", dot: "bg-cream", text: "#f2ede6" },
  cancelled: { bg: "rgba(220,38,38,0.10)", dot: "bg-destructive", text: "#dc2626" },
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
  const products = Array.isArray(productsData.products) ? productsData.products : [];
  const orderList: Order[] = Array.isArray(orders) ? orders : [];
  const conversationList: Conversation[] = Array.isArray(conversations) ? conversations : [];
  const mostLiked = [...products].sort(
    (a: { likeCount: number }, b: { likeCount: number }) => b.likeCount - a.likeCount
  )[0];
  const recentOrders = [...orderList]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  return {
    totalOrders: orderList.length,
    totalProducts: products.length,
    newOrders: orderList.filter((o) => o.status === "new").length,
    mostLiked: { name: mostLiked?.name || "N/A", likeCount: mostLiked?.likeCount || 0 },
    recentOrders,
    conversations: conversationList.slice(0, 3),
  };
}

const getInitials = (name: string) =>
  name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

const formatTime = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function DashboardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-admin-card bg-charcoal/[0.04] animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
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

  const kpis = data
    ? [
        {
          label: "Orders",
          value: String(data.totalOrders),
          meta: `${data.newOrders} awaiting reply`,
          ink: true,
        },
        {
          label: "Most Liked",
          value: data.mostLiked.name,
          meta: `${data.mostLiked.likeCount} likes`,
          ink: false,
        },
        {
          label: "Live Products",
          value: String(data.totalProducts),
          meta: "In catalog",
          ink: false,
        },
        {
          label: "New Orders",
          value: String(data.newOrders),
          meta: "Awaiting first reply",
          ink: false,
        },
      ]
    : [];

  return (
    <div>
      <PageHeader title="Overview" subtitle="How the atelier is doing" />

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {kpis.map((kpi, i) => (
              <motion.div key={kpi.label} {...fadeUp(0.07 * (i + 1), reducedMotion)}>
                <Card variant={kpi.ink ? "ink" : "default"} className="lift p-6">
                  <p
                    className={`text-[11px] tracking-[0.15em] uppercase ${
                      kpi.ink ? "text-brass" : "text-brass-dark"
                    }`}
                  >
                    {kpi.label}
                  </p>
                  <motion.p
                    {...popIn(0.12 + 0.07 * i)}
                    style={{ transformOrigin: ORIGIN_BOTTOM_LEFT }}
                    className={`text-3xl font-medium mt-3 truncate ${
                      kpi.ink ? "text-brass" : "text-charcoal"
                    }`}
                  >
                    {kpi.value}
                  </motion.p>
                  <p
                    className={`admin-late text-xs mt-2 ${
                      kpi.ink ? "text-cream/70" : "text-admin-muted"
                    }`}
                  >
                    {kpi.meta}
                  </p>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5">
            <motion.div className="lg:col-span-2" {...fadeUp(0.34, reducedMotion)}>
              <Card className="lift p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-medium text-charcoal">Recent orders</h2>
                  <Link
                    href="/admin/orders"
                    className="group relative inline-flex items-center gap-1 text-[11px] tracking-wider uppercase text-admin-muted hover:text-brass-dark transition-colors after:absolute after:-inset-y-[14px] after:-inset-x-2 after:content-['']"
                  >
                    View all
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                {data.recentOrders.length === 0 ? (
                  <p className="text-sm text-admin-muted py-6">No orders yet.</p>
                ) : (
                  data.recentOrders.map((order) => {
                    const sc = statusConfig[order.status] || statusConfig.new;
                    return (
                      <div
                        key={order._id}
                        className="flex items-center gap-3 py-3 border-b border-border/40 last:border-0 last:pb-0 first:pt-0"
                      >
                        <div className="w-9 h-9 rounded-full bg-charcoal/[0.06] flex items-center justify-center text-[11px] font-medium text-admin-muted shrink-0">
                          {getInitials(order.customerName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-charcoal truncate">
                            {order.customerName}
                          </p>
                          <p className="text-xs text-admin-muted mt-0.5">
                            {formatTime(order.createdAt)}
                          </p>
                        </div>
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
                          style={{ color: sc.text, backgroundColor: sc.bg }}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                          {order.status}
                        </span>
                        <span className="text-sm font-medium text-charcoal shrink-0">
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
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-medium text-charcoal">Messages</h2>
                  <Link
                    href="/admin/chat"
                    className="group relative inline-flex items-center gap-1 text-[11px] tracking-wider uppercase text-admin-muted hover:text-brass-dark transition-colors after:absolute after:-inset-y-[14px] after:-inset-x-2 after:content-['']"
                  >
                    Open
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                {data.conversations.length === 0 ? (
                  <p className="text-sm text-admin-muted py-6">No conversations yet.</p>
                ) : (
                  data.conversations.map((conv) => (
                    <div
                      key={conv.conversationId}
                      className="flex items-center gap-3 py-3 border-b border-border/40 last:border-0 last:pb-0 first:pt-0"
                    >
                      <div className="w-9 h-9 rounded-full bg-charcoal/[0.06] flex items-center justify-center text-[11px] font-medium text-admin-muted shrink-0">
                        {getInitials(conv.customerName || "?")}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-charcoal truncate">
                            {conv.customerName || "Unknown"}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span
                              className="w-2 h-2 rounded-full bg-burgundy shrink-0"
                              aria-label={`${conv.unreadCount} unread messages`}
                            />
                          )}
                        </div>
                        <p className="text-xs text-admin-muted truncate mt-0.5">
                          {conv.latestMessage?.content || "No messages yet"}
                        </p>
                      </div>
                      {conv.latestMessage && (
                        <span className="text-[10px] text-admin-muted shrink-0">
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
