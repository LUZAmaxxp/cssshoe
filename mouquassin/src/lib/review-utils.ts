import { z } from "zod";
import {
  REVIEWS_PAGE_SIZE,
  REVIEW_FIT_VALUES,
  REVIEW_FULL_LAYOUT_MIN,
  REVIEW_MAX_LIMIT,
  REVIEW_MAX_PHOTOS,
  REVIEW_TAGS,
  TAG_MIN_COUNT,
} from "./store-config";

export type ReviewFit = (typeof REVIEW_FIT_VALUES)[number];
export type ReviewTag = (typeof REVIEW_TAGS)[number];
export type ReviewSort = "recent" | "highest" | "lowest";

export const REVIEW_SORTS: readonly ReviewSort[] = ["recent", "highest", "lowest"];

export interface ReviewReply {
  text: string;
  createdAt: string;
}

export interface PublicReview {
  _id: string;
  customerName: string;
  city?: string;
  rating: number;
  text: string;
  createdAt: string;
  size?: string;
  fit?: ReviewFit;
  tags: string[];
  photos: string[];
  verifiedPurchase: boolean;
  featured: boolean;
  reply?: ReviewReply;
}

export interface ReviewStats {
  count: number;
  average: number;
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>;
  fit: { small: number; true: number; large: number; total: number };
  tags: Record<string, number>;
  photoCount: number;
}

export interface ReviewStatsFacets {
  summary: Array<{ count?: number; ratingSum?: number; photoCount?: number }>;
  distribution: Array<{ _id: number | string; count: number }>;
  fit: Array<{ _id: string; count: number }>;
  tags: Array<{ _id: string; count: number }>;
}

export interface ReviewListInput {
  productId: string;
  sort?: string | null;
  rating?: unknown;
  tag?: unknown;
  page?: unknown;
  limit?: unknown;
}

export interface ReviewListQuery {
  productId: string;
  sort: ReviewSort;
  rating?: number;
  tag?: ReviewTag;
  page: number;
  limit: number;
  skip: number;
  filter: Record<string, unknown>;
  sortSpec: Record<string, 1 | -1>;
}

export interface ReviewExtras {
  fit?: ReviewFit;
  tags?: string[];
}

export function isReviewFit(value: unknown): value is ReviewFit {
  return typeof value === "string" && (REVIEW_FIT_VALUES as readonly string[]).includes(value);
}

export function isReviewTag(value: unknown): value is ReviewTag {
  return typeof value === "string" && (REVIEW_TAGS as readonly string[]).includes(value);
}

export function isReviewSort(value: unknown): value is ReviewSort {
  return typeof value === "string" && (REVIEW_SORTS as readonly string[]).includes(value);
}

/** Keeps only whitelisted, de-duplicated tags in their submitted order. */
export function sanitizeTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (!isReviewTag(item) || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out.slice(0, REVIEW_TAGS.length);
}

/** Validates the optional new submit fields; old payloads without them pass. */
export function parseReviewExtras(input: {
  fit?: unknown;
  tags?: unknown;
}): { ok: true; extras: ReviewExtras } | { ok: false; error: string } {
  const extras: ReviewExtras = {};

  if (input.fit !== undefined && input.fit !== null && input.fit !== "") {
    if (!isReviewFit(input.fit)) return { ok: false, error: "Invalid fit value" };
    extras.fit = input.fit;
  }

  if (input.tags !== undefined && input.tags !== null) {
    if (!Array.isArray(input.tags)) return { ok: false, error: "Tags must be an array" };
    if (input.tags.some((tag) => !isReviewTag(tag))) {
      return { ok: false, error: "Invalid tag" };
    }
    const tags = Array.from(new Set(input.tags as string[]));
    if (tags.length > REVIEW_TAGS.length) {
      return { ok: false, error: "Too many tags" };
    }
    if (tags.length > 0) extras.tags = tags;
  }

  return { ok: true, extras };
}

function firstString(value: unknown): string | undefined {
  if (Array.isArray(value)) return firstString(value[0]);
  if (typeof value === "string") return value;
  return undefined;
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const raw = firstString(value) ?? (typeof value === "number" ? String(value) : undefined);
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

/** Zod schema for GET /api/reviews query params. Invalid values are clamped/ignored. */
export const reviewListQuerySchema = z.object({
  productId: z.preprocess(
    (v) => firstString(v)?.trim() ?? "",
    z.string().regex(/^[0-9a-fA-F]{24}$/)
  ),
  sort: z.preprocess(
    (v) => {
      const raw = firstString(v);
      return isReviewSort(raw) ? raw : "recent";
    },
    z.enum(REVIEW_SORTS as unknown as [ReviewSort, ...ReviewSort[]])
  ),
  rating: z.preprocess((v) => {
    const raw = firstString(v);
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;
  }, z.number().int().min(1).max(5).optional()),
  tag: z.preprocess(
    (v) => {
      const raw = firstString(v);
      return isReviewTag(raw) ? raw : undefined;
    },
    z.enum(REVIEW_TAGS as unknown as [ReviewTag, ...ReviewTag[]]).optional()
  ),
  page: z.preprocess((v) => clampInt(v, 1, 1, 10_000), z.number().int().min(1).max(10_000)),
  limit: z.preprocess(
    (v) => clampInt(v, REVIEWS_PAGE_SIZE, 1, REVIEW_MAX_LIMIT),
    z.number().int().min(1).max(REVIEW_MAX_LIMIT)
  ),
});

export type ParsedReviewListQuery = z.infer<typeof reviewListQuerySchema>;

/** Builds the approved-only filter, sort, skip and limit for the reviews list. */
export function buildReviewListQuery(input: ReviewListInput): ReviewListQuery {
  const parsedProductId = firstString(input.productId)?.trim() ?? "";
  const sort = isReviewSort(input.sort) ? input.sort : "recent";
  const rawRating =
    firstString(input.rating) ??
    (typeof input.rating === "number" ? String(input.rating) : undefined);
  const ratingNumber = rawRating ? Number(rawRating) : NaN;
  const rating =
    Number.isInteger(ratingNumber) && ratingNumber >= 1 && ratingNumber <= 5
      ? ratingNumber
      : undefined;
  const tag = isReviewTag(input.tag) ? input.tag : undefined;
  const page = clampInt(input.page, 1, 1, 10_000);
  const limit = clampInt(input.limit, REVIEWS_PAGE_SIZE, 1, REVIEW_MAX_LIMIT);

  const filter: Record<string, unknown> = { productId: parsedProductId, status: "approved" };
  if (rating) filter.rating = rating;
  if (tag) filter.tags = tag;

  const sortSpec: Record<string, 1 | -1> =
    sort === "highest"
      ? { rating: -1, createdAt: -1, _id: -1 }
      : sort === "lowest"
        ? { rating: 1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

  return {
    productId: parsedProductId,
    sort,
    rating,
    tag,
    page,
    limit,
    skip: (page - 1) * limit,
    filter,
    sortSpec,
  };
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  }
  return "";
}

interface LeanReviewLike {
  _id: unknown;
  customerName?: unknown;
  city?: unknown;
  rating?: unknown;
  text?: unknown;
  createdAt?: unknown;
  size?: unknown;
  fit?: unknown;
  tags?: unknown;
  photos?: unknown;
  verifiedPurchase?: unknown;
  featured?: unknown;
  reply?: { text?: unknown; createdAt?: unknown } | null;
}

/** Whitelisted public review fields. Never includes orderId, productId or contact data. */
export function serializePublicReview(row: LeanReviewLike): PublicReview {
  const city = typeof row.city === "string" ? row.city.trim() : "";
  const size = typeof row.size === "string" ? row.size.trim().slice(0, 20) : "";
  const fit = isReviewFit(row.fit) ? row.fit : undefined;
  const tags = sanitizeTags(row.tags);
  const photos = Array.isArray(row.photos)
    ? row.photos
        .filter((url): url is string => typeof url === "string" && /^https:\/\//.test(url))
        .slice(0, REVIEW_MAX_PHOTOS)
    : [];
  const replyText = typeof row.reply?.text === "string" ? row.reply.text.trim() : "";
  const reply =
    replyText.length > 0
      ? { text: replyText.slice(0, 400), createdAt: toIso(row.reply?.createdAt) }
      : undefined;

  return {
    _id: String(row._id),
    customerName: typeof row.customerName === "string" ? row.customerName : "",
    ...(city ? { city } : {}),
    rating: Number(row.rating) || 0,
    text: typeof row.text === "string" ? row.text : "",
    createdAt: toIso(row.createdAt),
    ...(size ? { size } : {}),
    ...(fit ? { fit } : {}),
    tags,
    photos,
    verifiedPurchase: Boolean(row.verifiedPurchase),
    featured: Boolean(row.featured),
    ...(reply ? { reply } : {}),
  };
}

interface TopCandidate {
  rating: number;
  text: string;
  featured?: boolean;
  createdAt: string;
}

/**
 * Picks the single "Top review" from approved reviews.
 * Featured wins; otherwise rating 4–5 with at least 60 characters, preferring
 * rating 5, then the longest text (capped at 400), then the most recent.
 * Returns null below REVIEW_FULL_LAYOUT_MIN approved reviews.
 */
export function pickTopReview<T extends TopCandidate>(reviews: T[]): T | null {
  if (reviews.length < REVIEW_FULL_LAYOUT_MIN) return null;

  const featured = reviews
    .filter((r) => r.featured === true)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  if (featured[0]) return featured[0];

  const candidates = reviews.filter(
    (r) => (r.rating === 4 || r.rating === 5) && r.text.trim().length >= 60
  );
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    const aLen = Math.min(a.text.trim().length, 400);
    const bLen = Math.min(b.text.trim().length, 400);
    if (bLen !== aLen) return bLen - aLen;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  return candidates[0] ?? null;
}

/** Cuts a quote at a word boundary with an ellipsis; never changes words. */
export function truncateQuote(text: string, maxLength = 120): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/** "Youssef Benali" → "Youssef B." (public review name suggestion). */
export function buildSuggestedName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = Array.from(parts[parts.length - 1])[0] ?? "";
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

/** Derives the purchased size from the matching order item; never trusts the client. */
export function deriveReviewSize(
  items: Array<{ productId?: unknown; size?: unknown }> | null | undefined,
  productId: string
): string | undefined {
  if (!Array.isArray(items)) return undefined;
  const item = items.find((it) => String(it?.productId ?? "") === String(productId));
  if (!item || typeof item.size !== "string") return undefined;
  const size = item.size.trim().slice(0, 20);
  return size || undefined;
}

export function formatRelativeDate(
  dateInput: string | Date,
  locale: string,
  now: number = Date.now()
): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const diffSeconds = (date.getTime() - now) / 1000;
  const abs = Math.abs(diffSeconds);
  let unit: Intl.RelativeTimeFormatUnit = "second";
  let value = Math.round(diffSeconds);

  if (abs >= 365 * 86400) {
    unit = "year";
    value = Math.round(diffSeconds / (365 * 86400));
  } else if (abs >= 30 * 86400) {
    unit = "month";
    value = Math.round(diffSeconds / (30 * 86400));
  } else if (abs >= 7 * 86400) {
    unit = "week";
    value = Math.round(diffSeconds / (7 * 86400));
  } else if (abs >= 86400) {
    unit = "day";
    value = Math.round(diffSeconds / 86400);
  } else if (abs >= 3600) {
    unit = "hour";
    value = Math.round(diffSeconds / 3600);
  } else if (abs >= 60) {
    unit = "minute";
    value = Math.round(diffSeconds / 60);
  }

  return new Intl.RelativeTimeFormat(locale || "en", { numeric: "auto" }).format(value, unit);
}

export function formatReviewDate(dateInput: string | Date, locale: string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale || "en", { day: "numeric", month: "short" }).format(date);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale || "en").format(value);
}

export function formatOneDecimal(value: number, locale: string): string {
  return new Intl.NumberFormat(locale || "en", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** Turns the Mongo $facet result into the public ReviewStats shape. */
export function finalizeReviewStatsFacet(facets?: Partial<ReviewStatsFacets> | null): ReviewStats {
  const summary = facets?.summary?.[0];
  const count = Math.max(0, Number(summary?.count) || 0);
  const ratingSum = Number(summary?.ratingSum) || 0;
  const average = count > 0 ? Math.round((ratingSum / count) * 10) / 10 : 0;

  const distribution: ReviewStats["distribution"] = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  for (const row of facets?.distribution ?? []) {
    const key = String(row?._id);
    if (key === "1" || key === "2" || key === "3" || key === "4" || key === "5") {
      distribution[key] = Math.max(0, Number(row.count) || 0);
    }
  }

  const fit: ReviewStats["fit"] = { small: 0, true: 0, large: 0, total: 0 };
  for (const row of facets?.fit ?? []) {
    if (!isReviewFit(row?._id)) continue;
    const n = Math.max(0, Number(row.count) || 0);
    fit[row._id] = (fit[row._id] ?? 0) + n;
    fit.total += n;
  }

  const tagCounts: Array<[string, number]> = [];
  for (const row of facets?.tags ?? []) {
    if (!isReviewTag(row?._id)) continue;
    const n = Math.max(0, Number(row.count) || 0);
    if (n >= TAG_MIN_COUNT) tagCounts.push([row._id, n]);
  }
  tagCounts.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const tags: Record<string, number> = {};
  for (const [tag, n] of tagCounts) tags[tag] = n;

  return {
    count,
    average,
    distribution,
    fit,
    tags,
    photoCount: Math.max(0, Number(summary?.photoCount) || 0),
  };
}

/** Pure fixture helper used by tests (mirrors the approved-only aggregation). */
export function computeReviewStats(
  rows: Array<{ rating?: unknown; fit?: unknown; tags?: unknown; photos?: unknown }>
): ReviewStats {
  let ratingSum = 0;
  const distributionCounts = new Map<string, number>();
  const fitCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  let photoCount = 0;

  for (const row of rows) {
    const rating = Number(row.rating);
    if (Number.isFinite(rating) && rating >= 1 && rating <= 5) {
      ratingSum += rating;
      const key = String(Math.trunc(rating));
      distributionCounts.set(key, (distributionCounts.get(key) ?? 0) + 1);
    }
    if (isReviewFit(row.fit)) {
      fitCounts.set(row.fit, (fitCounts.get(row.fit) ?? 0) + 1);
    }
    if (Array.isArray(row.tags)) {
      for (const tag of sanitizeTags(row.tags)) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    if (Array.isArray(row.photos)) photoCount += row.photos.length;
  }

  return finalizeReviewStatsFacet({
    summary: [{ count: rows.length, ratingSum, photoCount }],
    distribution: Array.from(distributionCounts, ([_id, count]) => ({ _id, count })),
    fit: Array.from(fitCounts, ([_id, count]) => ({ _id, count })),
    tags: Array.from(tagCounts, ([_id, count]) => ({ _id, count })),
  });
}
