"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/context";
import { useOverlay } from "@/components/ui/useOverlay";

interface Product {
  _id: string;
  name: string;
  price: number;
  images: string[];
  category: string;
  slug?: string;
}

export function SearchModal() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { t } = useLocale();

  const closeSearch = useCallback(() => {
    setOpen(false);
    setQuery("");
    setResults([]);
  }, []);

  const { dialogProps } = useOverlay({
    open,
    onClose: closeSearch,
    panelRef,
    triggerRef,
    initialFocusRef: inputRef,
  });

  const goToResults = () => {
    const q = query.trim();
    if (!q) return;
    closeSearch();
    router.push(`/shop?search=${encodeURIComponent(q)}`);
  };

  useEffect(() => {
    if (!query.trim()) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?search=${encodeURIComponent(query.trim())}&limit=8&hideOos=1`)
        .then((res) => (res.ok ? res.json() : { products: [] }))
        .then((data) => {
          if (!cancelled) setResults(data.products || []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const searchOverlay =
    open && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[150] flex flex-col">
            <button
              type="button"
              tabIndex={-1}
              aria-label={t("search.close")}
              onClick={closeSearch}
              className="absolute inset-0 h-full w-full cursor-default bg-charcoal/95 backdrop-blur-sm"
            />
            <div
              ref={panelRef}
              {...dialogProps}
              aria-labelledby="search-title"
              className="relative z-[1] mx-auto w-full max-w-xl px-4 pt-4 md:pt-8"
            >
              <h2 id="search-title" className="sr-only">
                {t("search.title")}
              </h2>
              {/* Search input */}
              <div className="flex items-center gap-3 border-b border-cream/15 pb-3">
                <Search className="w-5 h-5 text-cream/40 flex-shrink-0" aria-hidden="true" />
                <label htmlFor="site-search-input" className="sr-only">
                  {t("search.title")}
                </label>
                <input
                  ref={inputRef}
                  id="site-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQuery(next);
                    if (!next.trim()) setResults([]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") goToResults();
                  }}
                  placeholder={t("search.placeholder")}
                  className="flex-1 bg-transparent text-cream text-base placeholder:text-cream/25 focus:outline-none"
                />
                <button
                  onClick={closeSearch}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-cream/40 transition-colors hover:bg-cream/10 hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  aria-label={t("search.close")}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Results */}
              <div className="mt-4 max-h-[70vh] overflow-y-auto overscroll-contain">
                {loading && (
                  <p className="text-cream/30 text-sm text-center py-12">{t("search.searching")}</p>
                )}

                {!loading && query.trim() && results.length === 0 && (
                  <p className="text-cream/30 text-sm text-center py-12">{t("search.noResults")}</p>
                )}

                {!loading && results.length > 0 && (
                  <div className="space-y-1">
                    {results.map((product) => (
                      <Link
                        key={product._id}
                        href={`/shop/${product.slug || product._id}`}
                        onClick={closeSearch}
                        className="flex min-h-11 items-center gap-3 p-3 hover:bg-cream/5 transition-colors rounded focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                      >
                        <div className="w-11 h-11 bg-cream/5 flex-shrink-0 rounded overflow-hidden">
                          {product.images[0] ? (
                            <Image
                              src={product.images[0]}
                              alt={product.name}
                              width={44}
                              height={44}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-cream/20 text-[10px] font-heading">
                              M
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-cream text-sm truncate">{product.name}</p>
                          <p className="text-cream/30 text-[11px]">{product.category}</p>
                        </div>
                        <span className="text-cream/50 text-sm flex-shrink-0">
                          {product.price} DH
                        </span>
                      </Link>
                    ))}
                    <button
                      onClick={goToResults}
                      className="mt-2 flex min-h-11 w-full items-center justify-center border-t border-cream/10 py-3 text-xs text-cream/60 transition-colors hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      {t("search.viewAll")}
                    </button>
                  </div>
                )}

                {!query.trim() && (
                  <p className="text-cream/20 text-sm text-center py-12">
                    {t("search.typeToSearch")}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cream/80 transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
        aria-label={t("search.open")}
      >
        <Search className="w-4 h-4" aria-hidden="true" />
      </button>

      {searchOverlay}
    </>
  );
}
