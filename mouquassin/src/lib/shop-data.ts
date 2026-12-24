import { cache } from "react";
import { connectToDatabase } from "./db";
import { cached, reviewProductTag } from "./cache";
import Product from "@/models/Product";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import Order from "@/models/Order";
import Review from "@/models/Review";
import {
  applyOosVisibility,
  buildProductFilter,
  resolveSort,
  type ProductQuery,
} from "./product-filter";
import {
  finalizeReviewStatsFacet,
  pickTopReview,
  serializePublicReview,
  buildReviewListQuery,
  type PublicReview,
  type ReviewListInput,
  type ReviewStats,
  type ReviewStatsFacets,
} from "./review-utils";
import { REVIEW_FIT_VALUES } from "./store-config";
import type { Product as ProductDTO, ShopProduct, Pagination } from "./types";

const SHOP_FIELDS = "_id name slug coverImage price images category sizes likeCount";

interface LeanColor {
  name: string;
  hex?: string;
  images?: string[];
  sizes?: string[];
}

interface LeanProduct {
  _id: { toString(): string };
  name: string;
  description: string;
  price: number;
  coverImage?: string;
  images?: string[];
  sizes?: string[];
  colors?: LeanColor[];
  category: string;
  isArchived?: boolean;
  viewCount?: number;
  likeCount?: number;
  createdAt?: Date | string;
  slug?: string;
  stock?: Record<string, number> | Map<string, number>;
}

function normalizeStock(
  stock: LeanProduct["stock"]
): Record<string, number> | undefined {
  if (!stock) return undefined;
  if (stock instanceof Map) return Object.fromEntries(stock);
  return stock;
}

function serializeShopProduct(p: LeanProduct): ShopProduct {
  return {
    _id: String(p._id),
    name: p.name,
    price: p.price,
    ...(p.coverImage ? { coverImage: p.coverImage } : {}),
    images: p.images ?? [],
    category: p.category,
    sizes: p.sizes ?? [],
    likeCount: p.likeCount ?? 0,
    ...(p.slug ? { slug: p.slug } : {}),
  };
}

function serializeProduct(p: LeanProduct): ProductDTO {
  const stock = normalizeStock(p.stock);
  return {
    _id: String(p._id),
    name: p.name,
    description: p.description,
    price: p.price,
    ...(p.coverImage ? { coverImage: p.coverImage } : {}),
    images: p.images ?? [],
    sizes: p.sizes ?? [],
    colors: (p.colors ?? []).map((c) => ({
      name: c.name,
      hex: c.hex ?? "#000000",
      images: c.images ?? [],
      sizes: c.sizes ?? [],
    })),
    category: p.category,
    likeCount: p.likeCount ?? 0,
    viewCount: p.viewCount,
    isArchived: p.isArchived,
    ...(p.slug ? { slug: p.slug } : {}),
    ...(stock ? { stock } : {}),
    createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : undefined,
  };
}

/** First page of the shop grid plus pagination metadata. */
export async function fetchShopPageData(query: ProductQuery = {}, sort?: string): Promise<{
  products: ShopProduct[];
  pagination: Pagination;
}> {
  const key = `products:shop:${sort ?? ""}:${JSON.stringify(query)}`;
  return cached(key, 60_000, async () => {
    await connectToDatabase();

    const filter = buildProductFilter({ ...query, hideOos: true });
    const limit = 24;
    const [rows, total] = await Promise.all([
      Product.find(filter)
        .select(SHOP_FIELDS)
        .sort(resolveSort(sort))
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return {
      products: (rows as unknown as LeanProduct[]).map(serializeShopProduct),
      pagination: {
        page: 1,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  });
}

/** Distinct categories and sizes for the shop filter bar. */
export async function fetchShopFilters(): Promise<{ categories: string[]; sizes: string[] }> {
  return cached("products:filters", 300_000, async () => {
    await connectToDatabase();
    const [categories, sizes] = await Promise.all([
      Product.distinct("category", { isArchived: false }),
      Product.distinct("sizes", { isArchived: false }),
    ]);
    return {
      categories: categories
        .filter((c): c is string => typeof c === "string")
        .sort((a, b) => a.localeCompare(b)),
      sizes: sizes
        .filter((s): s is string => typeof s === "string")
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    };
  });
}

/** Deduped per request so generateMetadata and the page share one query. */
export const fetchProductBySlug = cache((slug: string): Promise<ProductDTO | null> =>
  cached(`products:slug:${slug}`, 60_000, async () => {
    await connectToDatabase();

    const isObjectId = /^[0-9a-fA-F]{24}$/.test(slug);
    const product = isObjectId
      ? await Product.findById(slug).lean()
      : await Product.findOne({ slug }).lean();
    if (!product || product.isArchived) return null;

    return serializeProduct(product as unknown as LeanProduct);
  })
);

export async function fetchRelatedProducts(
  productId: string,
  category: string
): Promise<ShopProduct[]> {
  return cached(`products:related:${productId}`, 300_000, async () => {
    await connectToDatabase();
    const filter: Record<string, unknown> = {
      isArchived: false,
      category,
      _id: { $ne: productId },
    };
    applyOosVisibility(filter);
    const rows = await Product.find(filter)
      .select(SHOP_FIELDS)
      .sort({ createdAt: -1 })
      .limit(4)
      .lean();

    return (rows as unknown as LeanProduct[]).map(serializeShopProduct);
  });
}

/** Fire-and-forget view tracking (previously done by the product GET API). */
export async function trackProductView(productId: string): Promise<void> {
  try {
    await connectToDatabase();
    await Promise.all([
      Product.updateOne({ _id: productId }, { $inc: { viewCount: 1 } }),
      AnalyticsEvent.create({ type: "product_view", productId }),
    ]);
  } catch {
    // Analytics must never break the page
  }
}

export interface ProductProof {
  views24h: number;
  viewsLastHour: number;
  sold30d: number;
}

export interface ProductViews {
  viewsLastHour: number;
  views24h: number;
}

/** Real rolling view counts from tracked product_view events (no padding). */
async function countProductViews(productId: string): Promise<ProductViews> {
  await connectToDatabase();
  const since1h = new Date(Date.now() - 60 * 60 * 1000);
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [row] = await AnalyticsEvent.aggregate<{ views24h?: number; viewsLastHour?: number }>([
    { $match: { type: "product_view", productId, createdAt: { $gte: since24h } } },
    {
      $group: {
        _id: null,
        views24h: { $sum: 1 },
        viewsLastHour: {
          $sum: { $cond: [{ $gte: ["$createdAt", since1h] }, 1, 0] },
        },
      },
    },
  ]);
  return {
    viewsLastHour: Math.max(0, Number(row?.viewsLastHour) || 0),
    views24h: Math.max(0, Number(row?.views24h) || 0),
  };
}

/** Cached rolling view counts, shared by the server render and live refresh. */
export async function fetchProductViews(productId: string): Promise<ProductViews> {
  try {
    return await cached(`products:proof:${productId}:views`, 5_000, () =>
      countProductViews(productId)
    );
  } catch {
    return { viewsLastHour: 0, views24h: 0 };
  }
}

/** Honest social-proof counts. Cached briefly per product. */
export async function fetchProductProof(productId: string): Promise<ProductProof> {
  try {
    return await cached(`products:proof:${productId}`, 5_000, async () => {
      const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const [views, soldRows] = await Promise.all([
        fetchProductViews(productId),
        connectToDatabase().then(() =>
          Order.aggregate<{ qty: number }>([
            { $match: { status: { $ne: "cancelled" }, createdAt: { $gte: since30d } } },
            { $unwind: "$items" },
            { $match: { "items.productId": productId } },
            { $group: { _id: null, qty: { $sum: { $ifNull: ["$items.qty", 0] } } } },
          ])
        ),
      ]);

      return {
        views24h: views.views24h,
        viewsLastHour: views.viewsLastHour,
        sold30d: soldRows[0]?.qty ?? 0,
      };
    });
  } catch {
    return { views24h: 0, viewsLastHour: 0, sold30d: 0 };
  }
}

export interface SuggestedCartProduct {
  _id: string;
  name: string;
  price: number;
  image: string;
  slug?: string;
  sizes: string[];
}

/** Pick one in-stock product to close the free-delivery gap. */
export async function fetchFreeDeliverySuggestion(excludeIds: string[], remaining: number): Promise<SuggestedCartProduct | null> {
  if (remaining <= 0) return null;
  return cached(`products:upsell:${remaining}:${excludeIds.slice().sort().join(",")}`, 120_000, async () => {
    await connectToDatabase();
    const rows = await Product.find({ isArchived: false, _id: { $nin: excludeIds } })
      .select("_id name price coverImage images sizes slug stock")
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
    type UpsellRow = { _id: unknown; name?: string; price?: number; coverImage?: string; images?: string[]; sizes?: string[]; slug?: string; stock?: Map<string, number> | Record<string, number> };
    const candidates = (rows as unknown as UpsellRow[])
      .map((p) => {
        const sizes = Array.isArray(p.sizes) ? p.sizes : [];
        const stock = p.stock instanceof Map ? Object.fromEntries(p.stock) : p.stock;
        const inStock = !stock || sizes.length === 0 ? true : sizes.some((s: string) => typeof (stock as Record<string, number> | undefined)?.[s] === "number" ? (stock as Record<string, number>)[s] > 0 : true);
        return {
          _id: String(p._id),
          name: String(p.name || ""),
          price: Number(p.price || 0),
          image: String(p.coverImage || p.images?.[0] || ""),
          slug: p.slug,
          sizes,
          inStock,
        };
      })
      .filter((p) => p.inStock && p.price > 0);

    // closest to remaining, prefer >= remaining, avoid far above (2x)
    const ranked = candidates
      .map((p) => {
        const diff = p.price - remaining;
        const score = diff >= 0 ? diff : Math.abs(diff) + 100000; // prefer covering gap
        return { p, diff, score };
      })
      .filter((x) => x.p.price <= Math.max(remaining * 2, remaining + 500))
      .sort((a, b) => a.score - b.score || a.p.price - b.p.price);

    const best = ranked[0]?.p;
    if (!best) return null;
    return { _id: best._id, name: best.name, price: best.price, image: best.image, slug: best.slug, sizes: best.sizes };
  });
}


export type { PublicReview, ReviewStats } from "./review-utils";

export interface ProductReviewsResult {
  reviews: PublicReview[];
  total: number;
  page: number;
  hasMore: boolean;
}

/** Approved-only review stats computed in one Mongo aggregation, cached 120s. */
export async function getReviewStats(productId: string): Promise<ReviewStats> {
  try {
    return await cached(
      `products:reviews:${productId}:stats`,
      120_000,
      async () => {
        await connectToDatabase();
        const [facets] = await Review.aggregate<ReviewStatsFacets>([
          { $match: { productId, status: "approved" } },
          {
            $facet: {
              summary: [
                {
                  $group: {
                    _id: null,
                    count: { $sum: 1 },
                    ratingSum: { $sum: "$rating" },
                    photoCount: { $sum: { $size: { $ifNull: ["$photos", []] } } },
                  },
                },
              ],
              distribution: [{ $group: { _id: "$rating", count: { $sum: 1 } } }],
              fit: [
                { $match: { fit: { $in: [...REVIEW_FIT_VALUES] } } },
                { $group: { _id: "$fit", count: { $sum: 1 } } },
              ],
              tags: [
                { $match: { tags: { $exists: true, $type: "array" } } },
                { $unwind: "$tags" },
                { $group: { _id: "$tags", count: { $sum: 1 } } },
              ],
            },
          },
        ]);
        return finalizeReviewStatsFacet(facets);
      },
      [reviewProductTag(productId)]
    );
  } catch {
    return finalizeReviewStatsFacet(null);
  }
}

/** Paginated, filterable approved reviews. Public fields only. */
export async function fetchProductReviews(params: ReviewListInput): Promise<ProductReviewsResult> {
  const query = buildReviewListQuery(params);
  try {
    return await cached(
      `products:reviews:${query.productId}:list:${query.sort}:${query.rating ?? "all"}:${query.tag ?? "all"}:${query.page}:${query.limit}`,
      120_000,
      async () => {
        await connectToDatabase();
        const [rows, total] = await Promise.all([
          Review.find(query.filter)
            .sort(query.sortSpec)
            .skip(query.skip)
            .limit(query.limit)
            .lean(),
          Review.countDocuments(query.filter),
        ]);
        return {
          reviews: rows.map((r) => serializePublicReview(r as never)),
          total,
          page: query.page,
          hasMore: query.skip + rows.length < total,
        };
      },
      [reviewProductTag(query.productId)]
    );
  } catch {
    return { reviews: [], total: 0, page: query.page, hasMore: false };
  }
}

/** The real approved "Top review" for the product info column; cached 120s. */
export async function fetchTopReview(productId: string): Promise<PublicReview | null> {
  try {
    return await cached(
      `products:reviews:${productId}:top`,
      120_000,
      async () => {
        await connectToDatabase();
        const rows = await Review.find({ productId, status: "approved" })
          .sort({ createdAt: -1 })
          .lean();
        return pickTopReview(rows.map((r) => serializePublicReview(r as never)));
      },
      [reviewProductTag(productId)]
    );
  } catch {
    return null;
  }
}
