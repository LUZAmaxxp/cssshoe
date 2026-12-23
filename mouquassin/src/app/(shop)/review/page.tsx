"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "@/i18n/context";

function ReviewPageInner() {
  const { t } = useLocale();
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle"|"loading"|"ok"|"already"|"error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) { setStatus("error"); setMsg(t("review.invalid")); return; }
    setStatus("loading"); setMsg("");
    try {
      const res = await fetch("/api/reviews/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, rating, customerName: name, city, text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setMsg(typeof data?.error === "string" ? data.error : t("review.error"));
        return;
      }
      if (data?.alreadySubmitted) { setStatus("already"); setMsg(t("review.already")); return; }
      setStatus("ok");
      setMsg(t("review.success"));
    } catch {
      setStatus("error");
      setMsg(t("review.error"));
    }
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-2xl border border-border bg-[#faf7f2] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">LYZANE</p>
        <h1 className="mt-4 font-heading text-4xl text-charcoal">{t("review.title")}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("review.subtitle")}</p>

        {!token ? (
          <p className="mt-8 text-sm text-destructive" role="alert">{t("review.invalid")}</p>
        ) : status === "ok" || status === "already" ? (
          <p className="mt-8 border border-border bg-white px-4 py-4 text-sm text-charcoal">{msg}</p>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{t("review.rating")}</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map((n) => (
                  <button key={n} type="button" onClick={() => setRating(n)} aria-label={String(n)} className={`h-11 w-11 border text-sm ${rating >= n ? "border-charcoal bg-charcoal text-cream" : "border-border bg-white text-charcoal"}`}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-charcoal">{t("review.name")}</label>
              <input value={name} onChange={(e)=>setName(e.target.value)} required minLength={2} maxLength={80} className="h-12 w-full border border-border bg-white px-3 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-brass" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-charcoal">{t("review.city")}</label>
              <input value={city} onChange={(e)=>setCity(e.target.value)} maxLength={80} className="h-12 w-full border border-border bg-white px-3 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-brass" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-charcoal">{t("review.text")}</label>
              <textarea value={text} onChange={(e)=>setText(e.target.value)} required minLength={5} maxLength={1200} className="min-h-[140px] w-full border border-border bg-white px-3 py-3 text-sm text-charcoal focus:outline-none focus:ring-1 focus:ring-brass" />
            </div>
            {status === "error" && <p className="text-sm text-destructive" role="alert">{msg}</p>}
            <button type="submit" disabled={status==="loading"} className="inline-flex h-[52px] items-center justify-center bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal disabled:opacity-50">
              {status === "loading" ? t("review.submitting") : t("review.submit")}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-cream px-4 py-28" />}>
      <ReviewPageInner />
    </Suspense>
  );
}
