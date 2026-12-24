import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Catalog data cache backed by Next's Data Cache (not process memory), so
 * entries survive across Vercel function instances and deployments — the
 * in-memory Map approach silently lost invalidation on every instance but
 * the one that handled the mutation.
 *
 * Each key maps to a tag taken from its first segment (`products:...` →
 * `products`), letting any mutation drop the whole catalog with
 * `invalidate("products:")`. TTL comes from the `revalidate` option.
 *
 * Never cache: cart, checkout, orders, session, analytics, anything
 * per-user. Note: `unstable_cache` is the Next 16 path for apps *without*
 * the `cacheComponents` flag (this app); migrate to `"use cache"` if that
 * flag is ever enabled.
 */
export async function cached<T>(
  key: string,
  ttlMs: number,
  fn: () => Promise<T>,
  extraTags: string[] = []
): Promise<T> {
  // Key everything the loader closes over into `key` (callers already do:
  // query/sort/searchParams/slug are all embedded in it).
  const wrapped = unstable_cache(fn, [key], {
    tags: [key.split(":")[0], ...extraTags],
    // revalidate: 0 would mean "forever" — clamp to ≥1s.
    revalidate: Math.max(1, Math.ceil(ttlMs / 1000)),
  });
  return wrapped();
}

/** Immediately expire every entry tagged with the prefix's first segment. */
export function invalidate(prefix: string): void {
  // { expire: 0 } = blocking expiry (admin edits must be visible on the
  // very next read, not after a stale-while-revalidate pass).
  revalidateTag(prefix.split(":")[0], { expire: 0 });
}

/** Tag attached to every cached review read for one product. */
export function reviewProductTag(productId: string): string {
  return `product-reviews:${productId}`;
}

/** Immediately expire cached review data for one product. */
export function invalidateProductReviews(productId: string): void {
  revalidateTag(reviewProductTag(productId), { expire: 0 });
}
