"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Star } from "lucide-react";
import { useLocale } from "@/i18n/context";
import { DrawCheck } from "@/components/motion/DrawCheck";
import { Stars } from "@/components/reviews/Stars";
import { VerifiedChip } from "@/components/reviews/VerifiedChip";
import { REVIEW_FIT_VALUES, REVIEW_TAGS } from "@/lib/store-config";
import { formatNumber, isReviewFit, type ReviewFit } from "@/lib/review-utils";

interface ContextData {
  productName: string;
  productImage: string;
  productUrl?: string;
  size: string | null;
  orderedAt: string;
  suggestedName: string;
}

type Phase = "loading" | "invalid" | "form" | "done" | "already";

const RATING_WORDS: Record<number, string> = {
  1: "review.ratingPoor",
  2: "review.ratingFair",
  3: "review.ratingGood",
  4: "review.ratingVeryGood",
  5: "review.ratingExcellent",
};

const FIT_LABELS: Record<ReviewFit, string> = {
  small: "review.fitSmall",
  true: "review.fitTrue",
  large: "review.fitLarge",
};

const MAX_TEXT = 1200;

function firstLine(text: string): string {
  const line = text.split(/\r?\n/)[0]?.trim() || text.trim();
  return line.length > 140 ? `${line.slice(0, 139).trimEnd()}…` : line;
}

function Wordmark() {
  return <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">LYZANE</p>;
}

function ReviewPageInner() {
  const { t, locale } = useLocale();
  const sp = useSearchParams();
  const token = sp.get("token") || "";

  const [phase, setPhase] = useState<Phase>("loading");
  const [context, setContext] = useState<ContextData | null>(null);

  const [rating, setRating] = useState<number | null>(null);
  const [fit, setFit] = useState<ReviewFit | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<{ rating?: string; name?: string; text?: string }>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ rating: number; name: string; text: string } | null>(
    null
  );

  const starRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const fitRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const nameRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("invalid");
      return;
    }
    const controller = new AbortController();
    void (async () => {
      try {
        const res = await fetch(`/api/reviews/context?token=${encodeURIComponent(token)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted) return;
        if (!res.ok || typeof data?.productName !== "string") {
          setPhase("invalid");
          return;
        }
        setContext({
          productName: data.productName,
          productImage: typeof data.productImage === "string" ? data.productImage : "",
          productUrl: typeof data.productUrl === "string" ? data.productUrl : undefined,
          size: typeof data.size === "string" ? data.size : null,
          orderedAt: typeof data.orderedAt === "string" ? data.orderedAt : "",
          suggestedName: typeof data.suggestedName === "string" ? data.suggestedName : "",
        });
        setName(typeof data.suggestedName === "string" ? data.suggestedName : "");
        setPhase("form");
      } catch {
        if (controller.signal.aborted) return;
        setPhase("invalid");
      }
    })();
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (phase === "form" || phase === "done" || phase === "already") {
      headingRef.current?.focus();
    }
  }, [phase]);

  function selectRating(value: number) {
    setRating(value);
    setErrors((prev) => ({ ...prev, rating: undefined }));
    setFormError("");
  }

  function onStarKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, value: number) {
    let next = value;
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    if (event.key === "ArrowRight") next = isRtl ? value - 1 : value + 1;
    else if (event.key === "ArrowLeft") next = isRtl ? value + 1 : value - 1;
    else if (event.key === "ArrowUp") next = value + 1;
    else if (event.key === "ArrowDown") next = value - 1;
    else if (event.key === "Home") next = 1;
    else if (event.key === "End") next = 5;
    else return;
    event.preventDefault();
    const clamped = ((next - 1 + 5) % 5) + 1;
    selectRating(clamped);
    starRefs.current[clamped - 1]?.focus();
  }

  function fitIndex(value: ReviewFit | null): number {
    if (!value) return 0;
    const idx = REVIEW_FIT_VALUES.indexOf(value);
    return idx < 0 ? 0 : idx;
  }

  function onFitKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    if (event.key === "ArrowRight") next = isRtl ? index - 1 : index + 1;
    else if (event.key === "ArrowLeft") next = isRtl ? index + 1 : index - 1;
    else if (event.key === "ArrowDown") next = index + 1;
    else if (event.key === "ArrowUp") next = index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = REVIEW_FIT_VALUES.length - 1;
    else return;
    event.preventDefault();
    const clamped = (next + REVIEW_FIT_VALUES.length) % REVIEW_FIT_VALUES.length;
    const value = REVIEW_FIT_VALUES[clamped];
    if (isReviewFit(value)) {
      setFit(value);
      fitRefs.current[clamped]?.focus();
    }
  }

  function toggleTag(tag: string) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: { rating?: string; name?: string; text?: string } = {};
    const trimmedName = name.trim();
    const trimmedText = text.trim();

    if (!rating) nextErrors.rating = t("review.ratingRequired");
    if (trimmedName.length < 2) nextErrors.name = t("review.nameError");
    if (trimmedText.length < 5) nextErrors.text = t("review.textError");

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError(t("review.formError"));
      if (nextErrors.rating) {
        starRefs.current[rating ? rating - 1 : 0]?.focus();
      } else if (nextErrors.name) {
        nameRef.current?.focus();
      } else {
        textRef.current?.focus();
      }
      return;
    }

    if (!rating) return;
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          rating,
          customerName: trimmedName,
          city: city.trim(),
          text: trimmedText,
          ...(fit ? { fit } : {}),
          ...(tags.length > 0 ? { tags } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(typeof data?.error === "string" ? data.error : t("review.error"));
        return;
      }
      setSubmitted({ rating, name: trimmedName, text: trimmedText });
      setPhase(data?.alreadySubmitted ? "already" : "done");
    } catch {
      setFormError(t("review.error"));
    } finally {
      setSubmitting(false);
    }
  }

  if (phase === "loading") {
    return (
      <main className="min-h-screen bg-cream px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Wordmark />
          <div
            className="mt-8 flex items-center gap-3 text-sm text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            <span className="h-4 w-4 animate-pulse rounded-full bg-brass/60" aria-hidden="true" />
            {t("review.loadingContext")}
          </div>
          <div
            className="mt-6 h-24 animate-pulse border border-border bg-[#faf7f2]"
            aria-hidden="true"
          />
          <div
            className="mt-6 h-64 animate-pulse border border-border bg-[#faf7f2]"
            aria-hidden="true"
          />
        </div>
      </main>
    );
  }

  if (phase === "invalid" || !context) {
    return (
      <main className="min-h-screen bg-cream px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Wordmark />
          <div className="mt-8 border border-border bg-[#faf7f2] p-6 md:p-8">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-3xl text-charcoal focus:outline-none md:text-4xl"
            >
              {t("review.title")}
            </h1>
            <p className="mt-4 text-sm text-destructive" role="alert">
              {t("review.invalid")}
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "done" || phase === "already") {
    const firstName = (submitted?.name || context.suggestedName).trim().split(/\s+/)[0] || "";
    const productLink = `https://lyzane.ma${context.productUrl || "/shop"}`;
    const shareText = t("review.shareMessage")
      .replace("{product}", context.productName)
      .replace("{url}", productLink);
    const waHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

    return (
      <main className="min-h-screen bg-cream px-4 pb-16 pt-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <Wordmark />
          <div className="mt-8 border border-border bg-[#faf7f2] px-5 py-8 text-center md:px-10 md:py-12">
            <DrawCheck className="mx-auto h-20 w-20" />
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-5 font-heading text-3xl leading-tight text-charcoal focus:outline-none md:text-4xl"
            >
              {phase === "already"
                ? t("review.alreadyTitle")
                : t("review.thankYouTitle").replace("{name}", firstName)}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              {phase === "already"
                ? t("review.already")
                : t("review.thankYouBody").replace("{product}", context.productName)}
            </p>

            {submitted && (
              <div className="mx-auto mt-6 max-w-sm border border-border bg-white p-4 text-start">
                <Stars
                  rating={submitted.rating}
                  size={16}
                  ariaLabel={t("product.reviewsStarsAria").replace(
                    "{rating}",
                    formatNumber(submitted.rating, locale)
                  )}
                />
                <p className="mt-2 text-sm leading-6 text-charcoal">{firstLine(submitted.text)}</p>
                <p className="mt-2 text-xs text-muted-foreground">{submitted.name}</p>
              </div>
            )}

            <div className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[52px] items-center justify-center border border-charcoal px-6 text-[11px] uppercase tracking-[0.2em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                {t("review.shareWhatsapp")}
              </a>
              <Link
                href="/shop"
                className="inline-flex h-[52px] items-center justify-center bg-charcoal px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-brass-dark focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                {t("review.browseCollection")}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const orderedLabel = (() => {
    if (!context.orderedAt) return "";
    const date = new Date(context.orderedAt);
    if (Number.isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
      }).format(date);
    } catch {
      return "";
    }
  })();
  const sizeLine = context.size
    ? orderedLabel
      ? t("review.sizeOrdered").replace("{size}", context.size).replace("{date}", orderedLabel)
      : `${t("review.sizeLabel")} ${context.size}`
    : orderedLabel
      ? t("review.orderedOn").replace("{date}", orderedLabel)
      : "";
  const ratingAria = (n: number) =>
    n === 1 ? t("review.starLabelOne") : t("review.starLabel").replace("{count}", String(n));
  const activeFitIdx = fitIndex(fit);

  return (
    <main className="min-h-screen bg-cream px-4 pb-40 pt-10 sm:px-6 md:pb-16">
      <div className="mx-auto max-w-2xl">
        <Wordmark />

        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-6 font-heading text-4xl leading-[1.08] text-charcoal focus:outline-none"
        >
          {t("review.heading")}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("review.formIntro")}</p>

        <div className="mt-6 flex items-center gap-4 border border-border bg-[#faf7f2] p-4">
          <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-white">
            {context.productImage ? (
              <Image
                src={context.productImage}
                alt={context.productName}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-heading text-2xl text-muted-foreground/50">
                L
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-heading text-lg leading-tight text-charcoal">
              {context.productName}
            </p>
            {sizeLine && <p className="mt-1 text-xs text-muted-foreground">{sizeLine}</p>}
            <VerifiedChip label={t("product.verifiedPurchase")} className="mt-2" />
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-8">
          {/* Rating */}
          <fieldset>
            <legend className="text-[11px] uppercase tracking-[0.16em] text-charcoal">
              {t("review.rating")}
            </legend>
            <div
              role="radiogroup"
              aria-label={t("review.ratingGroupAria")}
              aria-required="true"
              aria-describedby={errors.rating ? "rating-error" : "rating-word"}
              className="mt-3 flex gap-2"
            >
              {[1, 2, 3, 4, 5].map((n) => {
                const active = rating !== null && rating >= n;
                const selected = rating === n;
                return (
                  <button
                    key={n}
                    ref={(el) => {
                      starRefs.current[n - 1] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={ratingAria(n)}
                    tabIndex={rating ? (selected ? 0 : -1) : n === 1 ? 0 : -1}
                    onClick={() => selectRating(n)}
                    onKeyDown={(e) => onStarKeyDown(e, n)}
                    className={`flex h-[52px] w-[52px] items-center justify-center border transition-colors focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
                      active
                        ? "border-brass bg-brass/15 text-brass"
                        : "border-border bg-white text-brass/40 hover:border-brass/70"
                    }`}
                  >
                    <Star
                      className="h-7 w-7"
                      strokeWidth={1.5}
                      fill={active ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-2 min-h-5 text-sm">
              {errors.rating ? (
                <p id="rating-error" className="text-destructive" role="alert">
                  {errors.rating}
                </p>
              ) : (
                <p id="rating-word" className="text-xs text-muted-foreground" aria-live="polite">
                  {rating ? t(RATING_WORDS[rating]) : t("review.ratingPrompt")}
                </p>
              )}
            </div>
          </fieldset>

          {/* Fit */}
          <fieldset>
            <legend className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-charcoal">
              {t("review.fitTitle")}
              <span className="normal-case tracking-normal text-muted-foreground">
                · {t("review.fitOptional")}
              </span>
            </legend>
            <div
              role="radiogroup"
              aria-label={t("review.fitGroupAria")}
              className="mt-3 grid grid-cols-3 gap-2"
            >
              {REVIEW_FIT_VALUES.map((value, index) => {
                const selected = fit === value;
                return (
                  <button
                    key={value}
                    ref={(el) => {
                      fitRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={fit ? (selected ? 0 : -1) : index === 0 ? 0 : -1}
                    onClick={() => setFit(selected ? null : value)}
                    onKeyDown={(e) => onFitKeyDown(e, index)}
                    className={`min-h-12 border px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
                      selected
                        ? "border-charcoal bg-charcoal text-cream"
                        : "border-border bg-white text-charcoal hover:border-charcoal"
                    }`}
                  >
                    {t(FIT_LABELS[value])}
                  </button>
                );
              })}
            </div>
            <input type="hidden" name="fit" value={fit || ""} />
            <p className="sr-only" aria-live="polite">
              {activeFitIdx >= 0 && fit ? t(FIT_LABELS[fit]) : ""}
            </p>
          </fieldset>

          {/* Tags */}
          <fieldset>
            <legend className="text-[11px] uppercase tracking-[0.16em] text-charcoal">
              {t("review.tagsTitle")}{" "}
              <span className="normal-case tracking-normal text-muted-foreground">
                ·{" "}
                {t("review.tagsHint").replace("{count}", formatNumber(REVIEW_TAGS.length, locale))}
              </span>
            </legend>
            <div
              role="group"
              aria-label={t("review.tagsGroupAria")}
              className="mt-3 flex flex-wrap gap-2"
            >
              {REVIEW_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`min-h-11 border px-4 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
                      active
                        ? "border-charcoal bg-charcoal text-cream"
                        : "border-border bg-white text-charcoal hover:border-charcoal"
                    }`}
                  >
                    {t(`review.tags.${tag}`)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Review text */}
          <div>
            <label htmlFor="review-text" className="mb-1.5 block text-sm text-charcoal">
              {t("review.text")}{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id="review-text"
              ref={textRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (errors.text) setErrors((prev) => ({ ...prev, text: undefined }));
              }}
              required
              minLength={5}
              maxLength={MAX_TEXT}
              rows={5}
              placeholder={t("review.textPlaceholder")}
              aria-invalid={Boolean(errors.text)}
              aria-describedby={errors.text ? "text-error text-counter" : "text-counter"}
              className="min-h-[140px] w-full border border-border bg-white px-3.5 py-3 text-base leading-7 text-charcoal placeholder:text-muted-foreground/70 focus:border-charcoal focus:outline-none focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
            />
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div className="min-h-5 text-xs">
                {errors.text && (
                  <p id="text-error" className="text-destructive" role="alert">
                    {errors.text}
                  </p>
                )}
              </div>
              <p id="text-counter" className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {t("review.textCounter")
                  .replace("{count}", formatNumber(text.length, locale))
                  .replace("{max}", formatNumber(MAX_TEXT, locale))}
              </p>
            </div>
          </div>

          {/* Name + city */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="review-name" className="mb-1.5 block text-sm text-charcoal">
                {t("review.name")}{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="review-name"
                ref={nameRef}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                required
                minLength={2}
                maxLength={80}
                autoComplete="given-name"
                placeholder={t("review.namePlaceholder")}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
                className="h-12 w-full border border-border bg-white px-3.5 text-base text-charcoal placeholder:text-muted-foreground/70 focus:border-charcoal focus:outline-none focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              />
              {errors.name && (
                <p id="name-error" className="mt-1.5 text-xs text-destructive" role="alert">
                  {errors.name}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="review-city" className="mb-1.5 block text-sm text-charcoal">
                {t("review.city")}{" "}
                <span className="text-xs text-muted-foreground">· {t("review.optional")}</span>
              </label>
              <input
                id="review-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                maxLength={80}
                autoComplete="address-level2"
                placeholder={t("review.cityPlaceholder")}
                className="h-12 w-full border border-border bg-white px-3.5 text-base text-charcoal placeholder:text-muted-foreground/70 focus:border-charcoal focus:outline-none focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              />
            </div>
          </div>

          <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
            {t("review.reassurance")}
          </p>

          {/* Single responsive submit area: fixed bar on mobile, inline on desktop */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-cream/95 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3 backdrop-blur-sm md:static md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
            {formError && (
              <p className="mb-2 text-sm text-destructive md:mb-3" role="alert">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="h-[52px] w-full bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
            >
              {submitting ? t("review.submitting") : t("review.submit")}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-cream px-4 pb-16 pt-10 sm:px-6">
          <div className="mx-auto max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-muted-foreground">LYZANE</p>
          </div>
        </main>
      }
    >
      <ReviewPageInner />
    </Suspense>
  );
}
