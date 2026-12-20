"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { LoadingBlock, ErrorBlock } from "@/components/admin/AdminStates";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Segmented } from "@/components/admin/ui/Segmented";
import { Toast, useToast } from "@/components/admin/ui/Toast";
import { staggerDelay } from "@/components/admin/animation";
import { useRubberBandX } from "@/hooks/useRubberBandX";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

interface StatusStyle {
  dot: string;
  bg: string;
  text: string;
  label: string;
}
const statusStyles: Record<OrderStatus, StatusStyle> = {
  new: { dot: "bg-charcoal", bg: "rgba(13,12,10,0.06)", text: "#0d0c0a", label: "New" },
  contacted: { dot: "bg-brass", bg: "rgba(201,168,118,0.20)", text: "#7d6238", label: "Contacted" },
  confirmed: { dot: "bg-burgundy", bg: "rgba(114,47,55,0.12)", text: "#722f37", label: "Confirmed" },
  shipped: { dot: "bg-cream", bg: "#0d0c0a", text: "#f2ede6", label: "Shipped" },
  cancelled: { dot: "bg-destructive", bg: "rgba(220,38,38,0.10)", text: "#dc2626", label: "Cancelled" },
};

const filters = [
  { value: "all", label: "All" },
  ...ORDER_STATUSES.map((status) => ({
    value: status,
    label: statusStyles[status].label,
  })),
] as const;

type OrderFilter = (typeof filters)[number]["value"];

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
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const { toast, show, close, pause, resume } = useToast();
  const filterRef = useRubberBandX<HTMLDivElement>();
  const tableRef = useRubberBandX<HTMLDivElement>();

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
    () => orders.filter((order) => filter === "all" || order.status === filter),
    [filter, orders]
  );

  const updateStatus = async (
    orderId: string,
    nextStatus: OrderStatus,
    showUndo = true
  ) => {
    if (updatingId) return;
    const previous = orders.find((order) => order._id === orderId)?.status;
    if (!previous || previous === nextStatus) return;

    setUpdatingId(orderId);
    setStatusError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setOrders((current) =>
        current.map((order) =>
          order._id === orderId ? { ...order, status: nextStatus } : order
        )
      );
      if (showUndo) {
        show(`Order marked ${statusStyles[nextStatus].label.toLowerCase()}`, {
          undoLabel: "Undo",
          onUndo: () => void updateStatus(orderId, previous, false),
        });
      }
      // Secondary action: sweep the row so the eye lands on what changed.
      setFlashId(orderId);
      window.setTimeout(() => setFlashId(null), 700);
    } catch {
      setStatusError("Failed to update order status. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <LoadingBlock label="Loading orders..." />;
  if (error) return <ErrorBlock message={error} onRetry={loadOrders} />;

  return (
    <div>
      <PageHeader title="Orders" subtitle="Manage customer orders" />

      <div ref={filterRef} className="rb-x mb-5 overflow-x-auto">
        <Segmented
          options={filters.map((item) => ({ value: item.value, label: item.label }))}
          value={filter}
          onChange={setFilter}
          ariaLabel="Filter orders by status"
        />
      </div>

      {statusError && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-burgundy/10 px-4 py-3 text-sm text-burgundy" role="alert">
          <span>{statusError}</span>
          <button type="button" onClick={() => setStatusError(null)} className="underline underline-offset-2">
            Dismiss
          </button>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        {visibleOrders.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-admin-muted">No orders yet</p>
        ) : (
          <>
            <div ref={tableRef} className="rb-x hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    {["Customer", "Items", "Total", "Status", "Date", "Details"].map((heading) => (
                      <th key={heading} className="px-4 py-3 text-start text-[11px] tracking-[0.15em] uppercase text-brass-dark">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders.map((order, index) => {
                    const status = order.status as OrderStatus;
                    const expanded = expandedOrder === order._id;
                    return (
                      <OrderRow
                        key={order._id}
                        index={index}
                        order={order}
                        status={status}
                        expanded={expanded}
                        updating={updatingId === order._id}
                        flash={flashId === order._id}
                        onToggle={() => setExpandedOrder(expanded ? null : order._id)}
                        onStatusChange={(next) => void updateStatus(order._id, next)}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 p-3 md:hidden">
              {visibleOrders.map((order, index) => {
                const status = order.status as OrderStatus;
                const expanded = expandedOrder === order._id;
                return (
                  <div
                    key={order._id}
                    className="admin-rise rounded-2xl border border-border p-4"
                    style={{
                      ...staggerDelay(index),
                      transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
                      backgroundColor:
                        flashId === order._id ? "rgba(201,168,118,0.35)" : undefined,
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedOrder(expanded ? null : order._id)}
                      className="flex w-full items-start justify-between gap-3 text-start"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-charcoal">{order.customerName}</span>
                        <span className="mt-1 block text-xs text-admin-muted">
                          {new Date(order.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-medium text-charcoal">{order.totalPrice} DH</span>
                    </button>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <StatusPill status={status} />
                      <button
                        type="button"
                        aria-label={`${expanded ? "Hide" : "Show"} details for ${order.customerName}`}
                        aria-expanded={expanded}
                        onClick={() => setExpandedOrder(expanded ? null : order._id)}
                        className="press flex min-h-11 min-w-11 items-center justify-center rounded-full text-admin-muted hover:bg-charcoal/5"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    </div>
                    {expanded && (
                      <OrderDetails
                        order={order}
                        status={status}
                        updating={updatingId === order._id}
                        onStatusChange={(next) => void updateStatus(order._id, next)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>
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

function StatusSelect({
  status,
  updating,
  onChange,
}: {
  status: OrderStatus;
  updating: boolean;
  onChange: (status: OrderStatus) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-admin-muted">
      Status
      <select
        value={status}
        disabled={updating}
        onChange={(event) => onChange(event.target.value as OrderStatus)}
        className="min-h-11 rounded-xl border border-border bg-admin-card px-3 text-sm focus-visible:outline-none"
      >
        {ORDER_STATUSES.map((item) => {
          const style = statusStyles[item];
          return (
            <option
              key={item}
              value={item}
              style={{ color: style.text, backgroundColor: style.bg }}
            >
              {style.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function OrderRow({
  order,
  status,
  expanded,
  updating,
  index,
  flash,
  onToggle,
  onStatusChange,
}: {
  order: Order;
  status: OrderStatus;
  expanded: boolean;
  updating: boolean;
  index: number;
  flash: boolean;
  onToggle: () => void;
  onStatusChange: (status: OrderStatus) => void;
}) {
  return (
    <>
      <tr
        className="admin-rise border-b border-border/50 hover:bg-muted/20"
        style={{
          ...staggerDelay(index),
          transition: "background-color 0.5s cubic-bezier(0.25,0.1,0.25,1)",
          backgroundColor: flash ? "rgba(201,168,118,0.35)" : undefined,
        }}
      >
        <td className="px-4 py-3 text-sm font-medium text-charcoal">{order.customerName}</td>
        <td className="px-4 py-3 text-sm text-admin-muted">{order.items.length} item(s)</td>
        <td className="px-4 py-3 text-sm font-medium text-charcoal">{order.totalPrice} DH</td>
        <td className="px-4 py-3"><StatusPill status={status} /></td>
        <td className="px-4 py-3 text-sm text-admin-muted">
          {new Date(order.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </td>
        <td className="px-4 py-3">
          <button type="button" onClick={onToggle} aria-expanded={expanded} className="press flex min-h-11 min-w-11 items-center justify-center rounded-full text-admin-muted hover:bg-charcoal/5" aria-label={`${expanded ? "Hide" : "Show"} details for ${order.customerName}`}>
            <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border/50">
          <td colSpan={6} className="bg-muted/10 px-4 py-4">
            <OrderDetails order={order} status={status} updating={updating} onStatusChange={onStatusChange} />
          </td>
        </tr>
      )}
    </>
  );
}

function OrderDetails({
  order,
  status,
  updating,
  onStatusChange,
}: {
  order: Order;
  status: OrderStatus;
  updating: boolean;
  onStatusChange: (status: OrderStatus) => void;
}) {
  return (
    <div className="mt-4 space-y-4 border-t border-border/60 pt-4 text-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] tracking-[0.15em] uppercase text-brass-dark">Contact</p>
          <p>{order.phone}</p>
          {order.email && <p className="text-admin-muted">{order.email}</p>}
        </div>
        <div>
          <p className="text-[11px] tracking-[0.15em] uppercase text-brass-dark">Delivery</p>
          <p>{order.deliveryLocation?.address || "Not provided"}</p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-[11px] tracking-[0.15em] uppercase text-brass-dark">Items</p>
        <ul className="space-y-1">
          {order.items.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex justify-between gap-3">
              <span className="text-admin-muted">{item.name}{item.size ? ` (${item.size})` : ""} x{item.qty}</span>
              <span className="shrink-0 font-medium">{item.price * item.qty} DH</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill status={status} />
        <StatusSelect status={status} updating={updating} onChange={onStatusChange} />
      </div>
    </div>
  );
}
