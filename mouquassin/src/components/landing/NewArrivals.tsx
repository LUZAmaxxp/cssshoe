"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrivalsShowcase, ArrivalsWaiting, type ArrivalPair, type ArrivalsStrings } from "@/components/landing/sections/arrivals/ArrivalsShowcase";
import { useLocale } from "@/i18n/context";
import { useLandingText } from "@/lib/useLandingText";
import { displayName, formatPrice } from "@/lib/product-display";
import { selectForBuyBar, useBuySelection, type BuyProduct } from "@/lib/buy-selection";
import type { ShopProduct } from "@/lib/types";
import arrivalsText from "@/locales/landing/arrivals.json";

type ArrLocale = "en" | "fr" | "ar";
const TEXT = arrivalsText as unknown as Record<ArrLocale, { seeAll: string; showcase: ArrivalsStrings }>;

// Fields the API also returns that the shared ShopProduct type does not list.
type ApiProduct = ShopProduct & {
  colors?: { sizes?: string[] }[];
  stock?: Record<string, number> | null;
  compareAtPrice?: number | null;
};

const SLOTS = ["arrivals-01", "arrivals-02", "arrivals-03", "arrivals-04", "arrivals-05"];

/** Loads up to five new pairs and hands them to the section. The buy bar does the adding to the bag.
 *  The featured pair comes first, so the section and the bar start with the same shoe. */
export function NewArrivals({ featured = null }: { featured?: BuyProduct | null }) {
  const { locale } = useLocale();
  const lt = useLandingText();
  const text = TEXT[(locale as ArrLocale) in TEXT ? (locale as ArrLocale) : "en"];
  const [products, setProducts] = useState<ApiProduct[] | null>(null);
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>({});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch("/api/products?sort=newest&limit=5&hideOos=1", { signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Product request failed: ${res.status}`);
        return res.json();
      })
      .then((data: { products?: unknown }) => setProducts(Array.isArray(data.products) ? (data.products as ApiProduct[]).slice(0, 5) : []))
      .catch(() => { if (!signal.aborted) setProducts([]); });
    // The photos chosen in the admin. The pairs do not wait for them.
    fetch("/api/landing-media", { cache: "no-store", signal })
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: { media?: Record<string, { url: string; mediaType: "image" | "video" }> }) => { if (data.media) setMedia(data.media); })
      .catch(() => { /* the product photos are used */ });
    return () => controller.abort();
  }, []);

  const { selection } = useBuySelection(null);

  const list = useMemo(() => {
    if (!products) return [];
    const first: ApiProduct | null = featured && (products.find((p) => p._id === featured.id) ?? ({ _id: featured.id, slug: featured.slug, name: featured.name, price: featured.priceMAD, coverImage: featured.mainImage, images: featured.images, sizes: featured.sizes } as unknown as ApiProduct));
    const ordered = first ? [first, ...products.filter((p) => p._id !== first._id)].slice(0, 5) : products;
    return ordered.flatMap((product, i) => {
      const slot = media[SLOTS[i]];
      const photos = [...new Set([slot?.mediaType === "image" ? slot.url : "", product.coverImage, ...(product.images ?? [])])].filter((src): src is string => !!src);
      if (!photos.length) return [];
      const stock = product.stock ?? undefined;
      // A pair with several colours is chosen on its own page, so no sizes here.
      const sizes = product.colors?.length ? [] : (product.sizes ?? []).filter((s) => !stock || (stock[s] ?? 0) > 0);
      const shown = displayName(product.name || "");
      const pair: ArrivalPair = {
        id: product._id,
        href: `/shop/${product.slug || product._id}`,
        name: shown.name,
        variant: shown.variant || undefined,
        photos,
        price: typeof product.price === "number" ? formatPrice(product.price) : undefined,
        sizes,
      };
      const buy: BuyProduct = {
        id: product._id,
        slug: product.slug || product._id,
        name: product.name,
        priceMAD: product.price,
        compareAtPrice: product.compareAtPrice ?? null,
        mainImage: photos[0],
        images: photos,
        sizes,
        inStock: product._id === featured?.id ? featured.inStock : true, // the list itself only holds pairs in stock (hideOos=1)
      };
      return [{ pair, buy }];
    });
  }, [products, media, featured]);

  // Until the visitor picks something, the bar shows the same pair and the same photo as the section.
  const firstBuy = list[0]?.buy;
  const untouched = !selection || (selection.product.id === firstBuy?.id && selection.product.mainImage !== firstBuy.mainImage);
  useEffect(() => {
    if (firstBuy && untouched) selectForBuyBar({ product: firstBuy, size: selection?.size ?? null });
  }, [firstBuy, untouched, selection?.size]);

  const seeAll = { label: text.seeAll, href: "/shop" };
  if (!list.length) return <ArrivalsWaiting title={lt("newArrivals.title")} seeAll={seeAll} busy={products === null} />;

  return (
    <ArrivalsShowcase
      title={lt("newArrivals.title")}
      seeAll={seeAll}
      items={list.map((l) => l.pair)}
      strings={text.showcase}
      selected={selection && { id: selection.product.id, size: selection.size }}
      onSelect={(item, size) => {
        const found = list.find((l) => l.pair.id === item.id);
        if (found) selectForBuyBar({ product: found.buy, size });
      }}
    />
  );
}
