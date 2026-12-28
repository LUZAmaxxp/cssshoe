"use client";

import { useEffect, useState } from "react";
import { ArrivalsGrid, type Arrival } from "@/components/landing/sections/arrivals/ArrivalsGrid";
import { useLocale } from "@/i18n/context";
import { useLandingText } from "@/lib/useLandingText";
import { useCartStore } from "@/stores/cart";
import { trackMetaEvent } from "@/lib/meta-pixel";
import type { ShopProduct } from "@/lib/types";
import arrivalsText from "@/locales/landing/arrivals.json";

type ArrLocale = "en" | "fr" | "ar";
const TEXT = arrivalsText as Record<ArrLocale, { seeAll: string; sizes: string }>;

// Fields the API also returns that the shared ShopProduct type does not list.
type ApiProduct = ShopProduct & {
  colors?: { sizes?: string[] }[];
  stock?: Record<string, number> | null;
};

const SLOTS = ["arrivals-01", "arrivals-02", "arrivals-03", "arrivals-04", "arrivals-05"];

export function NewArrivals() {
  const { locale } = useLocale();
  const lt = useLandingText();
  const lang = (locale as ArrLocale) in TEXT ? (locale as ArrLocale) : "en";
  const text = TEXT[lang];
  const ensureItem = useCartStore((s) => s.ensureItem);

  const [products, setProducts] = useState<ApiProduct[] | null>(null);
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>(
    {}
  );
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [announce, setAnnounce] = useState("");


  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch("/api/products?sort=newest&limit=5&hideOos=1", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Product request failed: ${res.status}`);
        return res.json();
      })
      .then((data: { products?: unknown }) => {
        if (!active) return;
        const list = Array.isArray(data.products)
          ? (data.products as ApiProduct[]).slice(0, 5)
          : [];
        setProducts(list);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setProducts([]);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          media?: Record<string, { url: string; mediaType: "image" | "video" }>;
        };
        if (!cancelled && data.media) setMedia(data.media);
      } catch {
        // keep fallbacks
      } finally {
        if (!cancelled) setMediaLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loading = products === null || !mediaLoaded;
  if (loading) {
    return (
      <section id="new-arrivals" className="lza" aria-busy="true">
        <div className="lz-w">
          <div className="lza-top">
            <h2 className="lz-big">{lt("newArrivals.title")}</h2>
          </div>
          <div className="lza-g" data-count="5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="lza-t" data-fit="cover" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!products || products.length === 0) return null;

  const items: Arrival[] = [];
  const records: Record<string, ApiProduct> = {};
  products.slice(0, 5).forEach((product, index) => {
    const slotUrl = media[SLOTS[index]]?.url;
    const image = slotUrl || product.coverImage || product.images?.[0] || "";
    if (!image) return;
    const id = SLOTS[index];
    const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
    const stock = product.stock ?? undefined;
    const available = hasColors
      ? []
      : (product.sizes || []).filter((s) => !stock || (stock[s] ?? 0) > 0);
    records[id] = product;
    items.push({
      id,
      name: product.name || lt("newArrivals.title"),
      href: `/shop/${product.slug || product._id}`,
      image,
      price: typeof product.price === "number" ? `${product.price} DH` : undefined,
      sizes: available.length ? available : undefined,
      fit: "cover",
    });
  });

  if (items.length === 0) return null;

  const onAddSize = (item: Arrival, size: number | string) => {
    const product = records[item.id];
    if (!product) return;
    ensureItem({
      productId: product._id,
      name: product.name,
      price: product.price,
      size: String(size),
      image: product.coverImage || product.images?.[0] || item.image,
    });
    trackMetaEvent("AddToCart", {
      content_ids: [product._id],
      content_type: "product",
      content_name: product.name,
      num_items: 1,
      value: product.price,
      currency: "MAD",
    });
    setAnnounce(`${product.name} — ${size}`);
  };

  return (
    <>
      <ArrivalsGrid
        title={lt("newArrivals.title")}
        seeAll={{ label: text.seeAll, href: "/shop" }}
        items={items}
        sizesLabel={(name) => text.sizes.replace("{name}", name)}
        onAddSize={onAddSize}
      />
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
    </>
  );
}
