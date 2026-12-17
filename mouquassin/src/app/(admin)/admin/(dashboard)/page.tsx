"use client";

import { useEffect, useState } from "react";
import { ShoppingBag, Heart, Package } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";

interface DashboardMetrics {
  totalOrders: number;
  totalProducts: number;
  mostLikedProduct: string;
}

async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  const [productsRes, ordersRes] = await Promise.all([
    fetch("/api/products?limit=100"),
    fetch("/api/orders"),
  ]);
  if (!productsRes.ok || !ordersRes.ok) throw new Error("Request failed");
  const [productsData, orders] = await Promise.all([
    productsRes.json(),
    ordersRes.json(),
  ]);
  const products = Array.isArray(productsData.products) ? productsData.products : [];
  const orderList = Array.isArray(orders) ? orders : [];
  const mostLiked = [...products].sort(
    (a: { likeCount: number }, b: { likeCount: number }) => b.likeCount - a.likeCount
  )[0];
  return {
    totalOrders: orderList.length,
    totalProducts: products.length,
    mostLikedProduct: mostLiked?.name || "N/A",
  };
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalOrders: 0,
    totalProducts: 0,
    mostLikedProduct: "N/A",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchDashboardMetrics()
      .then((data) => {
        if (active) {
          setMetrics(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load dashboard metrics");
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
    fetchDashboardMetrics()
      .then((data) => {
        setMetrics(data);
        setError(null);
      })
      .catch(() => setError("Failed to load dashboard metrics"))
      .finally(() => setLoading(false));
  };

  const cards = [
    { label: "Total Orders", value: metrics.totalOrders, icon: ShoppingBag, color: "text-burgundy", bg: "bg-burgundy/10" },
    { label: "Most Liked", value: metrics.mostLikedProduct, icon: Heart, color: "text-brass", bg: "bg-brass/10" },
    { label: "Live Products", value: metrics.totalProducts, icon: Package, color: "text-charcoal", bg: "bg-charcoal/5" },
  ];

  if (loading) {
    return <LoadingBlock label="Loading dashboard..." />;
  }

  if (error) {
    return <ErrorBlock message={error} onRetry={retryLoad} />;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-charcoal mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl border border-border p-5">
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mb-3`}>
              <card.icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-2xl font-bold text-charcoal">{card.value}</p>
            <p className="text-[11px] tracking-wider uppercase text-muted-foreground mt-1">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
