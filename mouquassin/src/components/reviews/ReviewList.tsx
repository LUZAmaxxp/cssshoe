"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { ArrowUpDown, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useLocale } from "@/i18n/context";
import { EASE, drawerSpring } from "@/lib/motion";
import { REVIEW_SORTS, formatNumber, type PublicReview, type ReviewSort } from "@/lib/review-utils";
import { REVIEWS_PAGE_SIZE, REVIEW_TAGS } from "@/lib/store-config";
import { ReviewCard } from "./ReviewCard";
import { useReviewFilters } from "./ReviewFiltersContext";

interface ReviewListProps {
  productId: string;
  initialReviews: PublicReview[];
  initialTotal: number;
  initialPage: number;
  initialHasMore: boolean;
  topReview?: ReactNode;
}

function sortLabel(t: (key: string) => string, sort: ReviewSort): string {
  if (sort === "highest") return t("product.reviewsSortHighest");
  if (sort === "lowest") return t("product.reviewsSortLowest");
  return t("product.reviewsSortRecent");
}

function buildQuery(
  productId: string,
  sort: ReviewSort,
  rating: number | undefined,
  tag: string | undefined,
  page: number
): string {
  const params = new URLSearchParams({
    productId,
    sort,
    page: String(page),
    limit: String(REVIEWS_PAGE_SIZE),
  });
  if (rating) params.set("rating", String(rating));
  if (tag) params.set("tag", tag);
  return params.toString();
}

export function ReviewList({
  productId,
  initialReviews,
  initialTotal,
  initialPage,
  initialHasMore,
  topReview,
}: ReviewListProps) {
  const { t, locale } = useLocale();
  const { rating, tag, sort, setRating, setTag, setSort, clearFilters } = useReviewFilters();
  const [reviews, setReviews] = useState<PublicReview[]>(initialReviews);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterError, setFilterError] = useState("");
  const [moreError, setMoreError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const appliedKeyRef = useRef(`${sort}|${rating ?? ""}|${tag ?? ""}|0`);
  const pendingFocusIdRef = useRef<string | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);

  // Refetch page 1 when sort or filters change; keep the old list visible while loading.
  useEffect(() => {
    const key = `${sort}|${rating ?? ""}|${tag ?? ""}|${reloadKey}`;
    if (appliedKeyRef.current === key) return;
    appliedKeyRef.current = key;
    const controller = new AbortController();
    const qs = buildQuery(productId, sort, rating, tag, 1);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/reviews?${qs}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error("Failed to load reviews");
        if (controller.signal.aborted) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setTotal(typeof data.total === "number" ? data.total : 0);
        setPage(typeof data.page === "number" ? data.page : 1);
        setHasMore(Boolean(data.hasMore));
        setFilterError("");
        setMoreError("");
      } catch {
        if (controller.signal.aborted) return;
        setFilterError(t("product.reviewsLoadError"));
      }
    });

    return () => controller.abort();
  }, [productId, sort, rating, tag, reloadKey, startTransition, t]);

  useEffect(() => {
    const id = pendingFocusIdRef.current;
    if (!id) return;
    pendingFocusIdRef.current = null;
    const el = document.getElementById(`review-${id}`);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "nearest" });
    }
  }, [reviews]);

  async function loadMore() {
    if (loadingMore || isPending || !hasMore) return;
    setLoadingMore(true);
    setMoreError("");
    const nextPage = page + 1;
    const qs = buildQuery(productId, sort, rating, tag, nextPage);
    try {
      const res = await fetch(`/api/reviews?${qs}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error("Failed to load reviews");
      const incoming: PublicReview[] = Array.isArray(data.reviews) ? data.reviews : [];
      pendingFocusIdRef.current = incoming[0]?._id ?? null;
      setReviews((prev) => {
        const existing = new Set(prev.map((r) => r._id));
        return [...prev, ...incoming.filter((r) => !existing.has(r._id))];
      });
      setTotal(typeof data.total === "number" ? data.total : total);
      setPage(typeof data.page === "number" ? data.page : nextPage);
      setHasMore(Boolean(data.hasMore));
    } catch {
      setMoreError(t("product.reviewsLoadError"));
    } finally {
      setLoadingMore(false);
    }
  }

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    requestAnimationFrame(() => filterButtonRef.current?.focus());
  }, []);

  const countLabel = formatNumber(total, locale);
  const ratingLabel = rating ? formatNumber(rating, locale) : "";
  const tagLabel = tag ? t(`review.tags.${tag}`) : "";
  const announcement =
    rating && tag
      ? t("product.reviewsShowingRatingTag")
          .replace("{count}", countLabel)
          .replace("{rating}", ratingLabel)
          .replace("{tag}", tagLabel)
      : rating
        ? t("product.reviewsShowingRating")
            .replace("{count}", countLabel)
            .replace("{rating}", ratingLabel)
        : tag
          ? t("product.reviewsShowingTag").replace("{count}", countLabel).replace("{tag}", tagLabel)
          : t("product.reviewsShowingAll").replace("{count}", countLabel);
  const activeCount = (rating ? 1 : 0) + (tag ? 1 : 0);

  return (
    <div id="reviews-list" className="min-w-0" aria-busy={isPending || loadingMore}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">
            {t("product.reviewsShowingAll").replace("{count}", countLabel)}
          </p>
          {activeCount > 0 && (
            <div
              className="mt-2 flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t("product.reviewsShowingFilters")}
            >
              {rating && (
                <button
                  type="button"
                  onClick={() => setRating(undefined)}
                  aria-label={t("product.reviewsClearOne").replace("{filter}", `${ratingLabel} ★`)}
                  className="inline-flex min-h-11 items-center gap-1.5 border border-charcoal bg-charcoal px-3 text-xs text-cream transition-colors hover:bg-brass-dark focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
                >
                  {ratingLabel} ★
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {tag && (
                <button
                  type="button"
                  onClick={() => setTag(undefined)}
                  aria-label={t("product.reviewsClearOne").replace("{filter}", tagLabel)}
                  className="inline-flex min-h-11 items-center gap-1.5 border border-charcoal bg-charcoal px-3 text-xs text-cream transition-colors hover:bg-brass-dark focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
                >
                  {tagLabel}
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="relative hidden shrink-0 md:block">
          <label htmlFor="review-sort" className="sr-only">
            {t("product.reviewsSortLabel")}
          </label>
          <select
            id="review-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as ReviewSort)}
            className="h-11 min-w-[170px] appearance-none rounded-full border border-border bg-[#faf7f2] ps-4 pe-9 text-xs text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
          >
            {REVIEW_SORTS.map((option) => (
              <option key={option} value={option}>
                {sortLabel(t, option)}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="mt-3 flex gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border border-border bg-[#faf7f2] px-4 text-xs uppercase tracking-[0.12em] text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
        >
          <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          {t("product.reviewsSortButton")}
        </button>
        <button
          ref={filterButtonRef}
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border border-border bg-[#faf7f2] px-4 text-xs uppercase tracking-[0.12em] text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {t("product.reviewsFilterButton")}
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1.5 text-[10px] tabular-nums text-cream">
              {formatNumber(activeCount, locale)}
            </span>
          )}
        </button>
      </div>

      {topReview}

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <div
        className={`mt-6 grid grid-cols-1 gap-5 transition-opacity duration-200 motion-reduce:transition-none md:grid-cols-2 ${
          isPending ? "opacity-60" : "opacity-100"
        }`}
      >
        {reviews.length === 0 ? (
          <div className="border border-border bg-[#faf7f2] p-8 text-center md:col-span-2">
            <p className="text-sm text-muted-foreground">{t("product.reviewsNoMatch")}</p>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex min-h-11 items-center border border-charcoal px-5 text-[11px] uppercase tracking-[0.12em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                {t("product.reviewsClearFilters")}
              </button>
            )}
          </div>
        ) : (
          reviews.map((review) => <ReviewCard key={review._id} review={review} />)
        )}
      </div>

      {filterError && (
        <div
          className="mt-4 flex flex-wrap items-center gap-3 text-sm text-destructive"
          role="alert"
        >
          <span>{filterError}</span>
          <button
            type="button"
            onClick={() => setReloadKey((n) => n + 1)}
            className="inline-flex min-h-11 items-center border border-charcoal px-4 text-[11px] uppercase tracking-[0.12em] text-charcoal"
          >
            {t("product.reviewsRetry")}
          </button>
        </div>
      )}

      {moreError && (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {moreError}
        </p>
      )}

      {hasMore && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore || isPending}
            className="inline-flex min-h-[52px] w-full items-center justify-center border border-charcoal px-6 text-[11px] uppercase tracking-[0.16em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 disabled:opacity-50 md:w-auto"
          >
            {loadingMore
              ? t("product.reviewsLoading")
              : t("product.reviewsShowMore").replace(
                  "{count}",
                  formatNumber(REVIEWS_PAGE_SIZE, locale)
                )}
          </button>
        </div>
      )}

      <ReviewFilterSheet open={sheetOpen} onClose={closeSheet} />
    </div>
  );
}

const noopSubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

function ReviewFilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { rating, tag, sort, setRating, setTag, setSort } = useReviewFilters();
  const reduce = useReducedMotion() ?? false;
  const isClient = useIsClient();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],select:not([disabled]),textarea:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const pillClass = (active: boolean) =>
    `inline-flex min-h-11 items-center justify-center border px-4 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 ${
      active
        ? "border-charcoal bg-charcoal text-cream"
        : "border-border bg-white text-charcoal hover:border-charcoal"
    }`;

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] md:hidden">
          <m.button
            type="button"
            aria-label={t("product.reviewsCloseSheet")}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            className="absolute inset-0 touch-none bg-charcoal/35"
            onClick={onClose}
          />
          <m.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("product.reviewsSortAndFilter")}
            initial={reduce ? false : { y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={
              reduce
                ? { opacity: 1 }
                : { y: 32, opacity: 0, transition: { duration: 0.18, ease: EASE } }
            }
            transition={reduce ? { duration: 0 } : drawerSpring}
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] touch-pan-y overflow-y-auto overscroll-contain rounded-t-3xl bg-[#faf7f2] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-4 shadow-2xl"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-charcoal/15" aria-hidden="true" />
            <div className="mt-3 flex items-center justify-between gap-3">
              <h2 className="font-heading text-2xl text-charcoal">
                {t("product.reviewsSortAndFilter")}
              </h2>
              <button
                ref={closeRef}
                type="button"
                aria-label={t("product.reviewsCloseSheet")}
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <section className="mt-4" aria-labelledby="review-sheet-sort">
              <h3
                id="review-sheet-sort"
                className="text-[11px] uppercase tracking-[0.16em] text-brass-dark"
              >
                {t("product.reviewsSortLabel")}
              </h3>
              <div className="mt-2 grid gap-2">
                {REVIEW_SORTS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={sort === option}
                    onClick={() => setSort(option)}
                    className={`${pillClass(sort === option)} justify-start`}
                  >
                    {sortLabel(t, option)}
                  </button>
                ))}
              </div>
            </section>

            <section className="mt-5" aria-labelledby="review-sheet-rating">
              <h3
                id="review-sheet-rating"
                className="text-[11px] uppercase tracking-[0.16em] text-brass-dark"
              >
                {t("product.reviewsRatingFilter")}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={rating === undefined}
                  onClick={() => setRating(undefined)}
                  className={pillClass(rating === undefined)}
                >
                  {t("product.reviewsAllRatings")}
                </button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-pressed={rating === star}
                    onClick={() => setRating(star)}
                    className={pillClass(rating === star)}
                  >
                    {formatNumber(star, locale)} ★
                  </button>
                ))}
              </div>
            </section>

            <section className="mt-5" aria-labelledby="review-sheet-tag">
              <h3
                id="review-sheet-tag"
                className="text-[11px] uppercase tracking-[0.16em] text-brass-dark"
              >
                {t("product.reviewsTagFilter")}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={tag === undefined}
                  onClick={() => setTag(undefined)}
                  className={pillClass(tag === undefined)}
                >
                  {t("product.reviewsAllTags")}
                </button>
                {REVIEW_TAGS.map((tagValue) => (
                  <button
                    key={tagValue}
                    type="button"
                    aria-pressed={tag === tagValue}
                    onClick={() => setTag(tagValue)}
                    className={pillClass(tag === tagValue)}
                  >
                    {t(`review.tags.${tagValue}`)}
                  </button>
                ))}
              </div>
            </section>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-[52px] w-full bg-burgundy px-6 text-[11px] uppercase tracking-[0.16em] text-cream transition-colors hover:bg-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
            >
              {t("product.reviewsDone")}
            </button>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
