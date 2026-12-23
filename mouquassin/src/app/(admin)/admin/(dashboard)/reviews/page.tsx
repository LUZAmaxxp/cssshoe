"use client";

import { useEffect, useState } from "react";

type Review = {
  _id: string;
  productId: string;
  orderId: string;
  customerName: string;
  city?: string;
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
  verifiedPurchase: boolean;
  createdAt: string;
};

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [productId, setProductId] = useState("");
  const [generatedLink, setGeneratedLink] = useState("");

  async function load(nextStatus: typeof status) {
    setLoading(true);
    setError("");
    try {
      const qs = nextStatus === "all" ? "" : `&status=${nextStatus}`;
      const res = await fetch(`/api/reviews?admin=1${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to load");
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void (async () => {
      const qs = status === "all" ? "" : `&status=${status}`;
      const res = await fetch(`/api/reviews?admin=1${qs}`, { cache: "no-store" }).catch(() => null);
      if (!res) { setError("Failed to load"); setLoading(false); return; }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error || "Failed to load"); setLoading(false); return; }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generateLink() {
    setGeneratedLink("");
    const res = await fetch(`/api/reviews/token?orderId=${encodeURIComponent(orderId)}&productId=${encodeURIComponent(productId)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data?.error || "Failed to generate link"); return; }
    const link = data.url || data.path || "";
    setGeneratedLink(link);
    if (link && navigator.clipboard?.writeText) await navigator.clipboard.writeText(link).catch(() => {});
  }

  async function setReviewStatus(id: string, next: "approved" | "rejected" | "pending") {
    const res = await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) void load(status);
  }

  return (
    <main className="min-h-screen bg-[#f5f2ed] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Admin</p>
            <h1 className="mt-2 font-heading text-4xl text-charcoal">Reviews</h1>
            <p className="mt-2 text-sm text-muted-foreground">Approve real customer reviews before they appear on product pages.</p>
          </div>
          <div className="flex gap-2">
            {(["pending", "approved", "rejected", "all"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setStatus(s); void load(s); }}
                className={`h-10 border px-4 text-[11px] uppercase tracking-[0.12em] ${status === s ? "border-charcoal bg-charcoal text-cream" : "border-border bg-white text-charcoal"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 border border-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Generate signed review link (WhatsApp after delivery)</p>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input value={orderId} onChange={(e)=>setOrderId(e.target.value)} placeholder="Order ID (full or last 8, e.g. FF94D2AB)" className="h-11 border border-border px-3 text-sm" />
            <input value={productId} onChange={(e)=>setProductId(e.target.value)} placeholder="Product ID" className="h-11 border border-border px-3 text-sm" />
            <button type="button" onClick={() => void generateLink()} className="h-11 border border-charcoal bg-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-cream">Generate & copy</button>
          </div>
          {generatedLink && <p className="mt-3 break-all text-xs text-charcoal">{generatedLink}</p>}
        </div>

        {error && <p className="mt-6 text-sm text-destructive">{error}</p>}
        {loading ? (
          <p className="mt-8 text-sm text-muted-foreground">Loading...</p>
        ) : (
          <div className="mt-8 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews.</p>
            ) : (
              reviews.map((r) => (
                <article key={r._id} className="border border-border bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-charcoal">
                        {r.customerName}
                        {r.city ? ` · ${r.city}` : ""} {r.verifiedPurchase && <span className="text-muted-foreground">(verified)</span>}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Product: {r.productId} · Order: {r.orderId.slice(-8).toUpperCase()} · {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-charcoal">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                      <span className="border border-border px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{r.status}</span>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-charcoal">{r.text}</p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => void setReviewStatus(r._id, "approved")} className="h-10 border border-charcoal bg-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-cream">Approve</button>
                    <button type="button" onClick={() => void setReviewStatus(r._id, "rejected")} className="h-10 border border-border px-4 text-[11px] uppercase tracking-[0.12em] text-charcoal">Reject</button>
                    <button type="button" onClick={() => void setReviewStatus(r._id, "pending")} className="h-10 border border-border px-4 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Pending</button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}
