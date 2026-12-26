"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { ProductCard } from "@/components/shop/ProductCard";
import { useLocale } from "@/i18n/context";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { PackageOpen, X } from "lucide-react";
import type { ShopProduct, Pagination } from "@/lib/types";

export interface ShopFilters {
  category: string;
  search: string;
  sort: string;
  minPrice: string;
  maxPrice: string;
  size: string;
}

interface ShopContentProps {
  filters: ShopFilters;
  initialProducts: ShopProduct[];
  initialPagination: Pagination;
  initialCategories: string[];
  initialSizes: string[];
}

const SORT_OPTIONS = ["newest", "price-asc", "price-desc"] as const;

function cleanPrice(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? String(n) : "";
}

export function ShopContent({
  filters,
  initialProducts,
  initialPagination,
  initialCategories,
  initialSizes,
}: ShopContentProps) {
  const [products, setProducts] = useState<ShopProduct[]>(initialProducts);
  const [pagination, setPagination] = useState<Pagination | null>(initialPagination);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [minInput, setMinInput] = useState(filters.minPrice);
  const [maxInput, setMaxInput] = useState(filters.maxPrice);
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();

  const { category, search, sort, minPrice, maxPrice, size } = filters;

  // Meta: a shopper searched the catalogue. Re-fires only when the query
  // itself changes, not on every filter/sort/pagination update.
  useEffect(() => {
    if (!search) return;
    trackMetaEvent("Search", { search_string: search });
  }, [search]);
  const hasActiveFilters = Boolean(
    category || search || sort || minPrice || maxPrice || size
  );

  const updateParams = (patch: Partial<ShopFilters>) => {
    const next: ShopFilters = { ...filters, ...patch };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const fetchMore = async (page: number) => {
    setLoadingMore(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "24");
      if (category) params.set("category", category);
      if (search) params.set("search", search);
      if (sort) params.set("sort", sort);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (size) params.set("size", size);
      params.set("hideOos", "1");

      const res = await fetch(`/api/products?${params}`);
      if (!res.ok) throw new Error(`Product request failed: ${res.status}`);
      const data = await res.json();

      setProducts((prev) => [...prev, ...data.products]);
      setPagination(data.pagination);
      setCurrentPage(page);
    } catch {
      // Load-more failures stay silent; the button remains to retry
    } finally {
      setLoadingMore(false);
    }
  };

  const hasMore = pagination && currentPage < pagination.pages;

  const handleLoadMore = () => {
    if (hasMore && !loadingMore) {
      void fetchMore(currentPage + 1);
    }
  };

  const submitPrices = (e: React.FormEvent) => {
    e.preventDefault();
    const nextMin = cleanPrice(minInput);
    const nextMax = cleanPrice(maxInput);
    setMinInput(nextMin);
    setMaxInput(nextMax);
    updateParams({ minPrice: nextMin, maxPrice: nextMax });
  };

  const selectClass =
    "text-base md:text-xs tracking-[0.1em] uppercase bg-transparent border border-border rounded-full px-3 py-1.5 text-muted-foreground hover:text-charcoal transition-colors focus:outline-none focus:border-charcoal cursor-pointer";

  return (
    <>
      {/* Category filters */}
      {initialCategories.length > 0 && (
        <div className="mb-6">
          <div className="flex flex-wrap gap-4 md:gap-6 pb-3 border-b border-border">
            <button
              onClick={() => updateParams({ category: "" })}
              className={`text-xs tracking-[0.1em] uppercase pb-2 transition-colors ${
                !category
                  ? "text-charcoal border-b-2 border-brass -mb-[1px]"
                  : "text-muted-foreground hover:text-charcoal"
              }`}
            >
              {t("shop.all")}
            </button>
            {initialCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => updateParams({ category: cat })}
                className={`text-xs tracking-[0.1em] uppercase pb-2 transition-colors ${
                  category === cat
                    ? "text-charcoal border-b-2 border-brass -mb-[1px]"
                    : "text-muted-foreground hover:text-charcoal"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sort / size / price / search chip */}
      <div className="flex flex-wrap items-center gap-3 mb-8">
        {search && (
          <span className="inline-flex items-center gap-2 text-xs tracking-[0.1em] uppercase bg-charcoal text-white rounded-full pl-4 pr-2 py-1.5">
            “{search}”
            <button
              onClick={() => updateParams({ search: "" })}
              className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
              aria-label={t("shop.clearSearch")}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        )}

        <select
          value={sort || "newest"}
          onChange={(e) =>
            updateParams({ sort: e.target.value === "newest" ? "" : e.target.value })
          }
          className={selectClass}
          aria-label={t("shop.sort")}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {t(`shop.sort${opt === "newest" ? "Newest" : opt === "price-asc" ? "PriceAsc" : "PriceDesc"}`)}
            </option>
          ))}
        </select>

        {initialSizes.length > 0 && (
          <select
            value={size}
            onChange={(e) => updateParams({ size: e.target.value })}
            className={selectClass}
            aria-label={t("shop.size")}
          >
            <option value="">{t("shop.anySize")}</option>
            {initialSizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        )}

        <form onSubmit={submitPrices} className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder={t("shop.priceMin")}
            aria-label={t("shop.priceMin")}
            className="w-24 text-base md:text-xs bg-transparent border border-border rounded-full px-3 py-1.5 text-charcoal placeholder:text-muted-foreground/70 focus:outline-none focus:border-charcoal"
          />
          <span className="text-muted-foreground text-xs">–</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder={t("shop.priceMax")}
            aria-label={t("shop.priceMax")}
            className="w-24 text-base md:text-xs bg-transparent border border-border rounded-full px-3 py-1.5 text-charcoal placeholder:text-muted-foreground/70 focus:outline-none focus:border-charcoal"
          />
          <button
            type="submit"
            className="text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-charcoal transition-colors"
          >
            {t("shop.apply")}
          </button>
        </form>

        {hasActiveFilters && (
          <button
            onClick={() => {
              setMinInput("");
              setMaxInput("");
              updateParams({
                category: "",
                search: "",
                sort: "",
                minPrice: "",
                maxPrice: "",
                size: "",
              });
            }}
            className="text-xs tracking-[0.1em] uppercase text-charcoal underline underline-offset-4 hover:text-muted-foreground transition-colors"
          >
            {t("shop.clearFilters")}
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          {t("shop.noProducts")}
        </div>
      ) : (
        <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {products.map((product) => (
              <ProductCard key={product._id} {...product} />
            ))}

            {/* Sparse state placeholder */}
            {products.length < 4 && (
              <div className="bg-white rounded-xl border border-dashed border-border flex flex-col items-center justify-center text-center p-8 min-h-[280px]">
                <PackageOpen className="w-7 h-7 text-brass-ink mb-2.5" />
                <p className="text-sm text-muted-foreground mb-1">{t("shop.moreArriving")}</p>
                <p className="text-xs text-muted-foreground/70">{t("shop.newStyles")}</p>
              </div>
            )}
          </div>

          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-8 py-3 text-sm tracking-wider uppercase border border-charcoal text-charcoal hover:bg-charcoal hover:text-white transition-colors disabled:opacity-50"
              >
                {loadingMore ? "Loading..." : "Load More"}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
