"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Segmented } from "@/components/admin/ui/Segmented";
import { Toast, useToast } from "@/components/admin/ui/Toast";
import { EASE_IN, drawerSpring, staggerDelay } from "@/components/admin/animation";
import { useRubberBandX } from "@/hooks/useRubberBandX";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

const statusStyles: Record<OrderStatus, { dot: string; bg: string; text: string; label: string }> =
  {
    new: { dot: "bg-charcoal", bg: "rgba(13,12,10,0.06)", text: "#0d0c0a", label: "New" },
    contacted: {
      dot: "bg-brass",
      bg: "rgba(201,168,118,0.20)",
      text: "#5a4524",
      label: "Contacted",
    },
    confirmed: {
      dot: "bg-burgundy",
      bg: "rgba(114,47,55,0.12)",
      text: "#722f37",
      label: "Confirmed",
    },
    shipped: { dot: "bg-cream", bg: "#0d0c0a", text: "#f2ede6", label: "Shipped" },
    cancelled: {
      dot: "bg-danger",
      bg: "rgba(220,38,38,0.10)",
      text: "#b91c1c",
      label: "Cancelled",
    },
  };

const filters = ["all", ...ORDER_STATUSES] as const;
type OrderFilter = (typeof filters)[number];
const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  new: "contacted",
  contacted: "confirmed",
  confirmed: "shipped",
};

function matchesSearch(order: Order, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const shortId = order._id.slice(-8).toLowerCase();
  return order.customerName.toLowerCase().includes(q) || shortId.includes(q);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function whatsappHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (!digits) return null;
  const withCountry = digits.startsWith("212")
    ? digits
    : digits.startsWith("0")
      ? `212${digits.slice(1)}`
      : digits;
  return `https://wa.me/${withCountry}`;
}

async function fetchOrdersData(): Promise<Order[]> {
  const res = await fetch("/api/orders");
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("Invalid payload");
  return data;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("lyzane-admin-hidden-orders");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const { toast, show, close, pause, resume } = useToast();

  const hideCancelledOrder = (id: string) => {
    setHiddenIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem("lyzane-admin-hidden-orders", JSON.stringify(next));
      } catch {}
      return next;
    });
    setSelectedId((current) => (current === id ? null : current));
    show("Order removed from list");
  };

  const sendReviewRequest = async (order: Order) => {
    try {
      const res = await fetch("/api/reviews/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        show(data?.error || "Failed to generate review request");
        return;
      }
      const msg = String(data?.message || "");
      const href = whatsappHref(String(data?.phone || order.phone || ""));
      if (href && msg) {
        window.open(`${href}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
      } else if (msg) {
        await navigator.clipboard?.writeText(msg);
      }
      show(
        data?.emailed
          ? "Review email sent + WhatsApp ready"
          : "Review request ready (email not sent)"
      );
    } catch {
      show("Failed to generate review request");
    }
  };
  const filterRef = useRubberBandX<HTMLDivElement>();
  const tableRef = useRubberBandX<HTMLDivElement>();
  const reducedMotion = useReducedMotion() ?? false;
  const drawerRef = useRef<HTMLDivElement>(null);

  const loadOrders = () => {
    setLoading(true);
    setError(null);
    fetchOrdersData()
      .then(setOrders)
      .catch(() => setError("Failed to load orders"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetchOrdersData()
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch(() => {
        if (active) setError("Failed to load orders");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleOrders = useMemo(
    () => orders.filter((o) => !hiddenIds.includes(o._id)),
    [orders, hiddenIds]
  );

  const counts = useMemo(() => {
    const base: Record<string, number> = { all: visibleOrders.length };
    for (const s of ORDER_STATUSES) base[s] = visibleOrders.filter((o) => o.status === s).length;
    return base;
  }, [visibleOrders]);

  const filtered = useMemo(
    () =>
      visibleOrders.filter(
        (o) => (filter === "all" || o.status === filter) && matchesSearch(o, query)
      ),
    [filter, visibleOrders, query]
  );

  const selectedOrder = visibleOrders.find((o) => o._id === selectedId) || null;

  useEffect(() => {
    if (!selectedOrder) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedOrder]);

  const updateStatus = async (orderId: string, next: OrderStatus, showUndo = true) => {
    if (updatingId) return;
    const previous = orders.find((o) => o._id === orderId)?.status;
    if (!previous || previous === next) return;
    setUpdatingId(orderId);
    setStatusError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string" ? data.error : `Request failed: ${res.status}`
        );
      }
      setOrders((current) => current.map((o) => (o._id === orderId ? { ...o, status: next } : o)));
      setConfirmCancel(false);
      if (showUndo)
        show(`Order marked ${statusStyles[next].label.toLowerCase()}`, {
          undoLabel: "Undo",
          onUndo: () => void updateStatus(orderId, previous, false),
        });
      setFlashId(orderId);
      window.setTimeout(() => setFlashId(null), 700);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : "Failed to update order status. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingBlock label="Loading orders..." />;
  if (error) return <ErrorBlock message={error} onRetry={loadOrders} />;

  return (
    <div>
      <PageHeader title="Orders" subtitle="Manage customer orders" />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div ref={filterRef} className="rb-x overflow-x-auto">
          <Segmented
            variant="glass"
            options={filters.map((item) => ({
              value: item,
              label: item === "all" ? "All" : statusStyles[item].label,
              count: counts[item] ?? 0,
            }))}
            value={filter}
            onChange={setFilter}
            ariaLabel="Filter orders by status"
          />
        </div>
        <label className="glass flex min-h-11 items-center gap-2 rounded-full px-4 text-base md:text-sm text-admin-muted">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or order number"
            className="w-full min-w-0 bg-transparent text-charcoal outline-none placeholder:text-admin-muted/70 sm:w-64"
          />
        </label>
      </div>

      {statusError && (
        <div
          className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-burgundy/10 px-4 py-3 text-base md:text-sm text-burgundy"
          role="alert"
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        {visibleOrders.length === 0 ? (
          <p className="px-6 py-12 text-center text-base md:text-sm text-admin-muted">
            No orders yet
          </p>
        ) : (
          <>
            <div ref={tableRef} className="rb-x hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {["Customer", "Items", "Total", "Status", "Date"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-3 text-start text-base md:text-xs text-admin-muted"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders.map((order, index) => {
                    const status = order.status as OrderStatus;
                    const selected = selectedId === order._id;
                    return (
                      <tr
                        key={order._id}
                        tabIndex={0}
                        aria-selected={selected}
                        onClick={() => setSelectedId(order._id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(order._id);
                          }
                        }}
                        className="admin-rise cursor-pointer border-b border-border/50 hover:bg-muted/20"
                        style={{
                          ...staggerDelay(index),
                          transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
                          backgroundColor:
                            flashId === order._id
                              ? "rgba(201,168,118,0.35)"
                              : selected
                                ? "rgba(201,168,118,0.10)"
                                : undefined,
                        }}
                      >
                        <td className="px-4 py-3 text-base md:text-sm font-medium text-charcoal">
                          {order.customerName}
                        </td>
                        <td className="px-4 py-3 text-base md:text-sm text-admin-muted">
                          {order.items.length} item(s)
                        </td>
                        <td className="px-4 py-3 text-base md:text-sm font-medium text-charcoal">
                          {order.totalPrice} DH
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={status} />
                        </td>
                        <td className="px-4 py-3 text-base md:text-sm text-admin-muted">
                          {new Date(order.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {filtered.map((order, index) => {
                const status = order.status as OrderStatus;
                const selected = selectedId === order._id;
                return (
                  <button
                    key={order._id}
                    type="button"
                    onClick={() => setSelectedId(order._id)}
                    className="admin-rise w-full rounded-2xl border border-border p-4 text-start"
                    style={{
                      ...staggerDelay(index),
                      transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
                      backgroundColor:
                        flashId === order._id
                          ? "rgba(201,168,118,0.35)"
                          : selected
                            ? "rgba(201,168,118,0.10)"
                            : undefined,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-charcoal">
                          {order.customerName}
                        </span>
                        <span className="mt-1 block text-xs text-admin-muted">
                          {new Date(order.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-medium text-charcoal">
                        {order.totalPrice} DH
                      </span>
                    </div>
                    <div className="mt-3">
                      <StatusPill status={status} />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50">
            <motion.button
              type="button"
              aria-label="Close order details"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-charcoal/30"
              onClick={() => setSelectedId(null)}
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label={`Order ${selectedOrder._id.slice(-8)}`}
              initial={reducedMotion ? false : { x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={
                reducedMotion
                  ? { opacity: 1 }
                  : { x: 24, opacity: 0, transition: { duration: 0.18, ease: EASE_IN } }
              }
              transition={reducedMotion ? { duration: 0 } : drawerSpring}
              className="glass absolute inset-y-0 end-0 w-full max-w-[400px] overflow-y-auto rounded-none p-6 md:inset-y-4 md:end-4 md:rounded-3xl"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-admin-muted">Order #{selectedOrder._id.slice(-8)}</p>
                  <h2 className="mt-2 font-heading text-3xl text-charcoal">
                    {selectedOrder.customerName}
                  </h2>
                  <div className="mt-3">
                    <StatusPill status={selectedOrder.status as OrderStatus} />
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close details"
                  onClick={() => setSelectedId(null)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-charcoal/70 hover:bg-white/50"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-5 text-sm">
                <div>
                  <p className="text-xs text-admin-muted">Placed</p>
                  <p className="mt-1 text-charcoal">{formatDate(selectedOrder.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-admin-muted">Contact</p>
                  <p className="mt-1 text-charcoal">{selectedOrder.phone}</p>
                  {selectedOrder.email && <p className="text-admin-muted">{selectedOrder.email}</p>}
                </div>
                <div>
                  <p className="text-xs text-admin-muted">Delivery</p>
                  <p className="mt-1 text-charcoal">
                    {selectedOrder.deliveryLocation?.address || "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-xs text-admin-muted">Items</p>
                  <ul className="space-y-2">
                    {selectedOrder.items.map((item, index) => (
                      <li key={`${item.name}-${index}`} className="flex justify-between gap-3">
                        <span className="text-admin-muted">
                          {item.name}
                          {item.size ? ` (${item.size})` : ""} x{item.qty}
                        </span>
                        <span className="shrink-0 font-medium text-charcoal">
                          {item.price * item.qty} DH
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex justify-between border-t border-border/60 pt-3 font-medium text-charcoal">
                    <span>Total</span>
                    <span>{selectedOrder.totalPrice} DH</span>
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs text-admin-muted">Status timeline</p>
                  <ul className="space-y-2">
                    {ORDER_STATUSES.filter((s) => s !== "cancelled").map((s) => {
                      const done =
                        ORDER_STATUSES.indexOf(s) <=
                          ORDER_STATUSES.indexOf(selectedOrder.status as OrderStatus) &&
                        selectedOrder.status !== "cancelled";
                      return (
                        <li key={s} className="flex items-center gap-2 text-sm">
                          <span
                            className={`h-2 w-2 rounded-full ${done ? "bg-brass" : "bg-charcoal/15"}`}
                            aria-hidden="true"
                          />
                          <span className={done ? "text-charcoal" : "text-admin-muted"}>
                            {statusStyles[s].label}
                          </span>
                          {s === "new" && (
                            <span className="ms-auto text-xs text-admin-muted">
                              {formatDate(selectedOrder.createdAt)}
                            </span>
                          )}
                          {s === selectedOrder.status && s !== "new" && (
                            <span className="ms-auto text-xs text-admin-muted">Current</span>
                          )}
                        </li>
                      );
                    })}
                    {selectedOrder.status === "cancelled" && (
                      <li className="flex items-center gap-2 text-sm">
                        <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
                        <span className="text-charcoal">Cancelled</span>
                        <span className="ms-auto text-xs text-admin-muted">Current</span>
                      </li>
                    )}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {nextStatus[selectedOrder.status as OrderStatus] && (
                    <button
                      type="button"
                      disabled={updatingId === selectedOrder._id}
                      onClick={() =>
                        void updateStatus(
                          selectedOrder._id,
                          nextStatus[selectedOrder.status as OrderStatus] as OrderStatus
                        )
                      }
                      className="press inline-flex min-h-11 items-center rounded-full bg-burgundy px-5 text-base md:text-sm text-cream hover:bg-charcoal disabled:opacity-50"
                    >
                      Mark as{" "}
                      {statusStyles[
                        nextStatus[selectedOrder.status as OrderStatus] as OrderStatus
                      ].label.toLowerCase()}
                    </button>
                  )}
                  {(["new", "contacted", "confirmed"] as OrderStatus[]).includes(
                    selectedOrder.status as OrderStatus
                  ) &&
                    (confirmCancel ? (
                      <div className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-danger/20 bg-danger/[0.04] p-3">
                        <p className="w-full text-base md:text-xs text-admin-muted">
                          Cancel this order? Stock will be restored.
                        </p>
                        <button
                          type="button"
                          disabled={updatingId === selectedOrder._id}
                          onClick={() => void updateStatus(selectedOrder._id, "cancelled")}
                          className="press inline-flex min-h-11 items-center rounded-full bg-danger px-5 text-base md:text-sm text-white hover:bg-danger/90 disabled:opacity-50"
                        >
                          Confirm cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancel(false)}
                          className="press inline-flex min-h-11 items-center rounded-full border border-border bg-white/50 px-5 text-base md:text-sm text-charcoal hover:bg-white/80"
                        >
                          Keep order
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={updatingId === selectedOrder._id}
                        onClick={() => setConfirmCancel(true)}
                        className="press inline-flex min-h-11 items-center rounded-full border border-danger/30 px-5 text-base md:text-sm text-danger hover:bg-danger/[0.06] disabled:opacity-50"
                      >
                        Cancel order
                      </button>
                    ))}
                  {selectedOrder.status === "cancelled" && (
                    <button
                      type="button"
                      onClick={() => hideCancelledOrder(selectedOrder._id)}
                      className="press inline-flex min-h-11 items-center rounded-full border border-border bg-white/50 px-5 text-base md:text-sm text-charcoal hover:bg-white/80"
                    >
                      Remove from list
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void sendReviewRequest(selectedOrder)}
                    className="press inline-flex min-h-11 items-center rounded-full border border-border bg-white/50 px-5 text-sm text-charcoal hover:bg-white/80"
                  >
                    Send review request
                  </button>
                  {whatsappHref(selectedOrder.phone) ? (
                    <a
                      href={whatsappHref(selectedOrder.phone) as string}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="press inline-flex min-h-11 items-center rounded-full border border-border bg-white/50 px-5 text-base md:text-sm text-charcoal hover:bg-white/80"
                    >
                      Message on WhatsApp
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-base md:text-sm text-admin-muted opacity-50"
                    >
                      Message on WhatsApp
                    </button>
                  )}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <Toast toast={toast} onClose={close} onPause={pause} onResume={resume} />
    </div>
  );
}

function StatusPill({ status }: { status: OrderStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{ color: style.text, backgroundColor: style.bg }}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
