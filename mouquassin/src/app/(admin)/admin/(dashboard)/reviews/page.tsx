"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";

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
  size?: string;
  fit?: "small" | "true" | "large";
  tags?: string[];
  featured?: boolean;
  reply?: string;
};

const FIT_LABELS: Record<string, string> = {
  small: "Runs small",
  true: "True to size",
  large: "Runs large",
};

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orderId, setOrderId] = useState("");
  const [productId, setProductId] = useState("");
  const [generatedLink, setGeneratedLink] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusy, setReplyBusy] = useState("");
  const [featureBusy, setFeatureBusy] = useState("");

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
      if (!res) {
        setError("Failed to load");
        setLoading(false);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to load");
        setLoading(false);
        return;
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function generateLink() {
    setGeneratedLink("");
    const res = await fetch(
      `/api/reviews/token?orderId=${encodeURIComponent(orderId)}&productId=${encodeURIComponent(productId)}`
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data?.error || "Failed to generate link");
      return;
    }
    const link = data.url || data.path || "";
    setGeneratedLink(link);
    if (link && navigator.clipboard?.writeText)
      await navigator.clipboard.writeText(link).catch(() => {});
  }

  async function setReviewStatus(id: string, next: "approved" | "rejected" | "pending") {
    const res = await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) void load(status);
  }

  async function toggleFeatured(r: Review) {
    if (featureBusy) return;
    setFeatureBusy(r._id);
    setError("");
    const next = !r.featured;
    try {
      const res = await fetch(`/api/reviews/${r._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to update featured review");
        return;
      }
      setReviews((prev) =>
        prev.map((item) => {
          if (item._id === r._id) return { ...item, featured: next };
          if (next && item.productId === r.productId) return { ...item, featured: false };
          return item;
        })
      );
    } catch {
      setError("Failed to update featured review");
    } finally {
      setFeatureBusy("");
    }
  }

  async function saveReply(r: Review, remove = false) {
    if (replyBusy) return;
    const replyText = remove ? "" : (replyDrafts[r._id] ?? r.reply ?? "").trim();
    if (replyText.length > 400) {
      setError("Reply must be 400 characters or fewer");
      return;
    }
    setReplyBusy(r._id);
    setError("");
    try {
      const res = await fetch(`/api/reviews/${r._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply: replyText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to save reply");
        return;
      }
      const saved: string = data?.review?.reply || "";
      setReviews((prev) =>
        prev.map((item) => (item._id === r._id ? { ...item, reply: saved || undefined } : item))
      );
      setReplyDrafts((prev) => ({ ...prev, [r._id]: saved }));
    } catch {
      setError("Failed to save reply");
    } finally {
      setReplyBusy("");
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f2ed] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Admin</p>
            <h1 className="mt-2 font-heading text-4xl text-charcoal">Reviews</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Approve real customer reviews before they appear on product pages.
            </p>
          </div>
          <div className="flex gap-2">
            {(["pending", "approved", "rejected", "all"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s);
                  void load(s);
                }}
                className={`h-10 border px-4 text-[11px] uppercase tracking-[0.12em] ${status === s ? "border-charcoal bg-charcoal text-cream" : "border-border bg-white text-charcoal"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 border border-border bg-white p-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Generate signed review link (WhatsApp after delivery)
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Order ID (full or last 8, e.g. FF94D2AB)"
              className="h-11 border border-border px-3 text-sm"
            />
            <input
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Product ID"
              className="h-11 border border-border px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => void generateLink()}
              className="h-11 border border-charcoal bg-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-cream"
            >
              Generate & copy
            </button>
          </div>
          {generatedLink && <p className="mt-3 break-all text-xs text-charcoal">{generatedLink}</p>}
        </div>

        {error && (
          <p className="mt-6 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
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
                      <p className="flex flex-wrap items-center gap-2 text-sm text-charcoal">
                        <span>
                          {r.customerName}
                          {r.city ? ` · ${r.city}` : ""}{" "}
                          {r.verifiedPurchase && (
                            <span className="text-muted-foreground">(verified)</span>
                          )}
                        </span>
                        {r.featured && (
                          <span className="inline-flex items-center gap-1 border border-brass/50 bg-brass/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#5a4524]">
                            <Star className="h-3 w-3" fill="currentColor" aria-hidden="true" />
                            Top review
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Product: {r.productId} · Order: {r.orderId.slice(-8).toUpperCase()} ·{" "}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Size: {r.size || "—"} · Fit: {r.fit ? FIT_LABELS[r.fit] : "—"}
                      </p>
                      {r.tags && r.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {r.tags.map((tag) => (
                            <span
                              key={tag}
                              className="border border-border bg-[#faf7f2] px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-charcoal">
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </span>
                      <span className="border border-border px-2 py-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                        {r.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-charcoal">{r.text}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void setReviewStatus(r._id, "approved")}
                      className="h-10 border border-charcoal bg-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-cream"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void setReviewStatus(r._id, "rejected")}
                      className="h-10 border border-border px-4 text-[11px] uppercase tracking-[0.12em] text-charcoal"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => void setReviewStatus(r._id, "pending")}
                      className="h-10 border border-border px-4 text-[11px] uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      Pending
                    </button>
                    {r.status === "approved" && (
                      <button
                        type="button"
                        onClick={() => void toggleFeatured(r)}
                        disabled={featureBusy === r._id}
                        aria-pressed={Boolean(r.featured)}
                        aria-label={
                          r.featured
                            ? `Unfeature ${r.customerName}'s review`
                            : `Feature ${r.customerName}'s review`
                        }
                        className={`inline-flex h-10 items-center gap-1.5 border px-4 text-[11px] uppercase tracking-[0.12em] transition-colors disabled:opacity-50 ${
                          r.featured
                            ? "border-brass bg-brass/20 text-[#5a4524]"
                            : "border-border bg-white text-charcoal"
                        }`}
                      >
                        <Star
                          className="h-3.5 w-3.5"
                          fill={r.featured ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                        {r.featured ? "Featured" : "Feature"}
                      </button>
                    )}
                  </div>

                  {r.status === "approved" && (
                    <div className="mt-4 border-t border-border pt-4">
                      <label
                        htmlFor={`reply-${r._id}`}
                        className="block text-[11px] uppercase tracking-[0.12em] text-muted-foreground"
                      >
                        Reply from Lyzane (English, max 400)
                      </label>
                      <textarea
                        id={`reply-${r._id}`}
                        value={replyDrafts[r._id] ?? r.reply ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [r._id]: e.target.value }))
                        }
                        maxLength={400}
                        rows={2}
                        placeholder="Write a short reply shown under this review..."
                        className="mt-2 w-full border border-border bg-[#faf7f2] px-3 py-2 text-sm text-charcoal focus:border-charcoal focus:outline-none"
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void saveReply(r)}
                          disabled={replyBusy === r._id}
                          className="h-9 border border-charcoal bg-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-cream disabled:opacity-50"
                        >
                          {replyBusy === r._id ? "Saving..." : "Save reply"}
                        </button>
                        {r.reply && (
                          <button
                            type="button"
                            onClick={() => void saveReply(r, true)}
                            disabled={replyBusy === r._id}
                            className="h-9 border border-border px-4 text-[11px] uppercase tracking-[0.12em] text-muted-foreground disabled:opacity-50"
                          >
                            Remove
                          </button>
                        )}
                        <span className="ms-auto text-[11px] tabular-nums text-muted-foreground">
                          {(replyDrafts[r._id] ?? r.reply ?? "").length} / 400
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}
