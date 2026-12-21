export interface ProductQuery {
  category?: string | null;
  search?: string | null;
  minPrice?: string | number | null;
  maxPrice?: string | number | null;
  size?: string | null;
  /** Hide products whose configured stock shows every size at 0. */
  hideOos?: boolean;
  /** Admin-only: include archived products in results. */
  includeArchived?: boolean;
}

/** Hide sold-out products. Products with no stock map (legacy/untracked) and
 *  products without sizes stay visible; a configured map means missing or 0
 *  entries count as out of stock. */
export function applyOosVisibility(filter: Record<string, unknown>): void {
  filter.$expr = {
    $or: [
      { $eq: [{ $type: "$stock" }, "missing"] },
      { $eq: [{ $size: { $ifNull: ["$sizes", []] } }, 0] },
      {
        $gt: [
          {
            $max: {
              $map: {
                input: { $objectToArray: { $ifNull: ["$stock", {}] } },
                as: "entry",
                in: "$$entry.v",
              },
            },
          },
          0,
        ],
      },
    ],
  };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Shared between the products API and the server-rendered shop page. */
export function buildProductFilter(query: ProductQuery): Record<string, unknown> {
  const filter: Record<string, unknown> = query.includeArchived ? {} : { isArchived: false };

  if (query.category) filter.category = query.category;
  if (query.size) filter.sizes = query.size;

  if (query.search && query.search.trim()) {
    const regex = { $regex: escapeRegex(query.search.trim()), $options: "i" };
    filter.$or = [{ name: regex }, { category: regex }];
  }

  const min = query.minPrice !== null && query.minPrice !== undefined && query.minPrice !== ""
    ? Number(query.minPrice)
    : NaN;
  const max = query.maxPrice !== null && query.maxPrice !== undefined && query.maxPrice !== ""
    ? Number(query.maxPrice)
    : NaN;
  if (Number.isFinite(min) || Number.isFinite(max)) {
    const priceFilter: Record<string, number> = {};
    if (Number.isFinite(min)) priceFilter.$gte = min;
    if (Number.isFinite(max)) priceFilter.$lte = max;
    filter.price = priceFilter;
  }

  if (query.hideOos) applyOosVisibility(filter);

  return filter;
}

export const PRODUCT_SORTS = {
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
} as const;

export type ProductSort = keyof typeof PRODUCT_SORTS;

export function resolveSort(sort?: string | null): Record<string, 1 | -1> {
  if (sort && sort in PRODUCT_SORTS) return PRODUCT_SORTS[sort as ProductSort];
  return PRODUCT_SORTS.newest;
}
