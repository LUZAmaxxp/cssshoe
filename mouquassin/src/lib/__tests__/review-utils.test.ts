import { describe, expect, it } from "vitest";
import {
  buildReviewListQuery,
  buildSuggestedName,
  computeReviewStats,
  deriveReviewSize,
  finalizeReviewStatsFacet,
  formatRelativeDate,
  parseReviewExtras,
  pickTopReview,
  reviewListQuerySchema,
  sanitizeTags,
  serializePublicReview,
  truncateQuote,
} from "../review-utils";

const longText =
  "The leather feels supple from day one and the stitching is clean, comfortable for long walks.";

describe("pickTopReview", () => {
  const base = (overrides: Record<string, unknown> = {}) => ({
    _id: Math.random().toString(36),
    rating: 5,
    text: longText,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  });

  it("returns null below REVIEW_FULL_LAYOUT_MIN approved reviews", () => {
    expect(pickTopReview([base(), base()])).toBeNull();
  });

  it("prefers a featured review even with a lower rating or short text", () => {
    const featured = base({ rating: 3, text: "Short", featured: true });
    const better = base({ rating: 5, text: `${longText} ${longText}` });
    const result = pickTopReview([featured, better, base()]);
    expect(result).toBe(featured);
  });

  it("prefers rating 5 over rating 4 when neither is featured", () => {
    const four = base({ rating: 4, text: `${longText} ${longText}` });
    const five = base({ rating: 5, text: longText });
    expect(pickTopReview([four, five, base()])).toBe(five);
  });

  it("prefers longer text up to 400 characters, then recency", () => {
    const longer = base({ text: `${longText} ${longText}` });
    const shorter = base({ text: longText });
    expect(pickTopReview([shorter, longer, base()])).toBe(longer);

    const older = base({ text: longText, createdAt: "2025-01-01T00:00:00.000Z" });
    const newer = base({ text: longText, createdAt: "2026-01-01T00:00:00.000Z" });
    expect(pickTopReview([older, newer, base()])).toBe(newer);
  });

  it("skips reviews rated below 4 or with text shorter than 60 characters", () => {
    const low = base({ rating: 3 });
    const short = base({ text: "Too short to be a featured quote here." });
    const good = base({});
    expect(pickTopReview([low, short, good])).toBe(good);
  });

  it("caps text length at 400 when comparing", () => {
    const a = base({ text: "a".repeat(450), createdAt: "2026-01-02T00:00:00.000Z" });
    const b = base({ text: "b".repeat(420), createdAt: "2026-01-01T00:00:00.000Z" });
    // Both cap at 400, so the more recent one wins.
    expect(pickTopReview([a, b, base()])).toBe(a);
  });
});

describe("review stats aggregation", () => {
  it("computes count, average, distribution, fit, tags and photos from approved rows", () => {
    const stats = computeReviewStats([
      { rating: 5, fit: "true", tags: ["comfort", "leather"], photos: ["https://a", "https://b"] },
      { rating: 4, fit: "true", tags: ["comfort"] },
      { rating: 5, fit: "small", tags: ["comfort", "design"] },
      { rating: 2 }, // old review without fit/tags/photos
    ]);

    expect(stats.count).toBe(4);
    expect(stats.average).toBe(4);
    expect(stats.distribution).toEqual({ "1": 0, "2": 1, "3": 0, "4": 1, "5": 2 });
    expect(stats.fit).toEqual({ small: 1, true: 2, large: 0, total: 3 });
    // tags below TAG_MIN_COUNT are omitted from the output
    expect(stats.tags).toEqual({ comfort: 3 });
    expect(stats.photoCount).toBe(2);
  });

  it("hides tags below TAG_MIN_COUNT and handles an empty facet", () => {
    const empty = finalizeReviewStatsFacet(null);
    expect(empty).toEqual({
      count: 0,
      average: 0,
      distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
      fit: { small: 0, true: 0, large: 0, total: 0 },
      tags: {},
      photoCount: 0,
    });

    const stats = finalizeReviewStatsFacet({
      summary: [{ count: 2, ratingSum: 9, photoCount: 0 }],
      distribution: [
        { _id: 5, count: 1 },
        { _id: 4, count: 1 },
      ],
      fit: [{ _id: "true", count: 2 }],
      tags: [
        { _id: "comfort", count: 2 },
        { _id: "delivery", count: 1 },
        { _id: "not-a-tag", count: 9 },
      ],
    });
    expect(stats.average).toBe(4.5);
    expect(stats.tags).toEqual({ comfort: 2 });
    expect(stats.fit.total).toBe(2);
  });

  it("ignores missing fit and tags from old reviews", () => {
    const stats = computeReviewStats([{ rating: 4 }, { rating: 4 }, { rating: 4 }]);
    expect(stats.fit).toEqual({ small: 0, true: 0, large: 0, total: 0 });
    expect(stats.tags).toEqual({});
  });
});

describe("review extras validation", () => {
  it("accepts valid fit and whitelisted deduped tags", () => {
    const res = parseReviewExtras({ fit: "true", tags: ["comfort", "comfort", "design"] });
    expect(res).toEqual({ ok: true, extras: { fit: "true", tags: ["comfort", "design"] } });
  });

  it("passes old payloads without new fields", () => {
    expect(parseReviewExtras({})).toEqual({ ok: true, extras: {} });
    expect(parseReviewExtras({ fit: "", tags: [] })).toEqual({ ok: true, extras: {} });
  });

  it("rejects invalid fit and unknown tags or non-arrays", () => {
    expect(parseReviewExtras({ fit: "huge" }).ok).toBe(false);
    expect(parseReviewExtras({ tags: ["comfort", "fake"] }).ok).toBe(false);
    expect(parseReviewExtras({ tags: "comfort" }).ok).toBe(false);
  });

  it("sanitizes tags to the whitelist and strips duplicates", () => {
    expect(sanitizeTags(["comfort", "nope", "comfort", "service"])).toEqual(["comfort", "service"]);
    expect(sanitizeTags("comfort")).toEqual([]);
  });
});

describe("review list query builder", () => {
  const productId = "507f1f77bcf86cd799439011";

  it("builds default recent pagination", () => {
    const q = buildReviewListQuery({ productId });
    expect(q.sort).toBe("recent");
    expect(q.page).toBe(1);
    expect(q.limit).toBe(6);
    expect(q.skip).toBe(0);
    expect(q.filter).toEqual({ productId, status: "approved" });
    expect(q.sortSpec).toEqual({ createdAt: -1, _id: -1 });
  });

  it("applies sort, rating and tag filters", () => {
    const q = buildReviewListQuery({
      productId,
      sort: "highest",
      rating: "5",
      tag: "comfort",
      page: "3",
      limit: "10",
    });
    expect(q.sortSpec).toEqual({ rating: -1, createdAt: -1, _id: -1 });
    expect(q.filter).toEqual({ productId, status: "approved", rating: 5, tags: "comfort" });
    expect(q.skip).toBe(20);
  });

  it("clamps invalid and out-of-range params", () => {
    const q = buildReviewListQuery({
      productId,
      sort: "weird",
      rating: 99,
      tag: "nope",
      page: -4,
      limit: 999,
    });
    expect(q.sort).toBe("recent");
    expect(q.rating).toBeUndefined();
    expect(q.tag).toBeUndefined();
    expect(q.page).toBe(1);
    expect(q.limit).toBe(12);
    expect(q.filter).toEqual({ productId, status: "approved" });
  });

  it("zod schema parses and clamps query strings", () => {
    const ok = reviewListQuerySchema.parse({
      productId,
      sort: "lowest",
      rating: "4",
      tag: "delivery",
      page: "2",
      limit: "50",
    });
    expect(ok).toEqual({
      productId,
      sort: "lowest",
      rating: 4,
      tag: "delivery",
      page: 2,
      limit: 12,
    });

    expect(reviewListQuerySchema.safeParse({ productId: "not-an-id" }).success).toBe(false);
  });
});

describe("public serializers and helpers", () => {
  it("never exposes orderId, productId or contact fields", () => {
    const review = serializePublicReview({
      _id: "abc",
      orderId: "secret-order",
      productId: "secret-product",
      customerName: "Youssef B.",
      city: "Casablanca",
      rating: 5,
      text: "Great pair",
      createdAt: new Date("2026-02-01T10:00:00.000Z"),
      size: "42",
      fit: "true",
      tags: ["comfort", "bogus"],
      photos: ["https://res.cloudinary.com/x.jpg", "javascript:alert(1)"],
      verifiedPurchase: true,
      featured: true,
      reply: { text: "Merci !", createdAt: new Date("2026-02-02T10:00:00.000Z") },
      phone: "0600000000",
      email: "a@b.com",
    } as never);

    expect(review).toMatchObject({
      _id: "abc",
      customerName: "Youssef B.",
      city: "Casablanca",
      rating: 5,
      size: "42",
      fit: "true",
      tags: ["comfort"],
      photos: ["https://res.cloudinary.com/x.jpg"],
      verifiedPurchase: true,
      featured: true,
    });
    expect(review.reply).toEqual({
      text: "Merci !",
      createdAt: "2026-02-02T10:00:00.000Z",
    });
    expect("orderId" in review).toBe(false);
    expect("productId" in review).toBe(false);
    expect("phone" in review).toBe(false);
    expect("email" in review).toBe(false);
  });

  it("derives size from the matching order item and ignores other products", () => {
    const items = [
      { productId: "other", size: "40" },
      { productId: "p1", size: " 42 " },
    ];
    expect(deriveReviewSize(items, "p1")).toBe("42");
    expect(deriveReviewSize(items, "missing")).toBeUndefined();
    expect(deriveReviewSize(null, "p1")).toBeUndefined();
  });

  it("builds a suggested name from the customer name", () => {
    expect(buildSuggestedName("Youssef Benali")).toBe("Youssef B.");
    expect(buildSuggestedName("Salma")).toBe("Salma");
    expect(buildSuggestedName("  ")).toBe("");
  });

  it("truncates quotes at a word boundary without rewriting words", () => {
    const quote = truncateQuote("one two three four five six seven", 14);
    expect(quote).toBe("one two three…");
    expect(truncateQuote("short", 120)).toBe("short");
  });

  it("formats relative dates per locale", () => {
    const now = Date.parse("2026-03-01T12:00:00.000Z");
    expect(formatRelativeDate("2026-02-15T12:00:00.000Z", "en", now)).toBe("2 weeks ago");
    expect(formatRelativeDate("2026-02-15T12:00:00.000Z", "fr", now)).toBe("il y a 2 semaines");
  });
});
