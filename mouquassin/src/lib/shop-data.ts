import { cache } from "react";
import { connectToDatabase } from "./db";
import { cached } from "./cache";
import Product from "@/models/Product";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import {
  applyOosVisibility,
  buildProductFilter,
  resolveSort,
  type ProductQuery,
} from "./product-filter";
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
