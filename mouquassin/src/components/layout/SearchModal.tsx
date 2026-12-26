"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/context";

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
  const router = useRouter();
  const { t } = useLocale();

  const goToResults = () => {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    setQuery("");
    setResults([]);
    router.push(`/shop?search=${encodeURIComponent(q)}`);
  };

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      setTimeout(() => inputRef.current?.focus(), 150);
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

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

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-cream/80 transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
        aria-label={t("search.open")}
      >
        <Search className="w-4 h-4" aria-hidden="true" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[150] bg-charcoal/95 backdrop-blur-sm flex flex-col">
          <div className="container mx-auto px-4 pt-4 md:pt-8 max-w-xl">
            {/* Search input */}
            <div className="flex items-center gap-3 border-b border-cream/15 pb-3">
              <Search className="w-5 h-5 text-cream/40 flex-shrink-0" />
              <input
                ref={inputRef}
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
                onClick={() => { setOpen(false); setQuery(""); setResults([]); }}
                className="w-8 h-8 flex items-center justify-center text-cream/40 hover:text-cream transition-colors"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="mt-4 max-h-[70vh] overflow-y-auto">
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
                      onClick={() => { setOpen(false); setQuery(""); setResults([]); }}
                      className="flex items-center gap-3 p-3 hover:bg-cream/5 transition-colors rounded"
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
                          <div className="w-full h-full flex items-center justify-center text-cream/20 text-[10px] font-heading">M</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream text-sm truncate">{product.name}</p>
                        <p className="text-cream/30 text-[11px]">{product.category}</p>
                      </div>
                      <span className="text-cream/50 text-sm flex-shrink-0">{product.price} DH</span>
                    </Link>
                  ))}
                  <button
                    onClick={goToResults}
                    className="w-full text-center py-3 mt-2 text-xs tracking-[0.15em] uppercase text-cream/60 hover:text-cream border-t border-cream/10 transition-colors"
                  >
                    {t("search.viewAll")}
                  </button>
                </div>
              )}

              {!query.trim() && (
                <p className="text-cream/20 text-sm text-center py-12">{t("search.typeToSearch")}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
