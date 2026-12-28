"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "motion/react";
import { ChevronDown, Truck, RefreshCw } from "lucide-react";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { useOverlay } from "@/components/ui/useOverlay";
import { useCartStore } from "@/stores/cart";
import { useWishlistStore, useWishlistHydrated } from "@/stores/wishlist";
import { useLocale } from "@/i18n/context";
import { craftLinkFor } from "@/lib/product-craft";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { trackMetaEvent } from "@/lib/meta-pixel";
import {
  FREE_DELIVERY_THRESHOLD,
  LOW_STOCK_THRESHOLD,
  PROOF_MIN_LIFETIME_VIEWS,
  PROOF_MIN_SAVES,
  PROOF_MIN_SOLD_30D,
  PAY_ON_DELIVERY,
  RETURN_DAYS,
  WHATSAPP_CONFIRM_BEFORE_SHIP,
  SHOW_DELIVERY_WINDOW,
  SHOW_FREE_DELIVERY_CLAIM,
  SHOW_RECENTLY_VIEWED,
  SHOW_SIZE_HELPER,
  REVIEW_MIN_COUNT,
} from "@/lib/store-config";
import { RecentlyViewed, trackRecentlyViewed } from "@/components/product/RecentlyViewed";
import { SizeHelper } from "@/components/product/SizeHelper";
import { useAddFeedback } from "@/components/motion/useAddFeedback";
import { AddToBagButton } from "@/components/motion/AddToBagButton";
import { HeartButton } from "@/components/motion/HeartButton";
import { EASE } from "@/lib/motion";
import type { Product, ShopProduct } from "@/lib/types";
import type { ProductProof } from "@/lib/shop-data";
import type { PublicReview } from "@/lib/review-utils";

interface ProductDetailProps {
  product: Product;
  related: ShopProduct[];
  proof: ProductProof;
  reviews: PublicReview[];
  reviewSummary: { count: number; average: number };
  ratingLink?: React.ReactNode;
  featuredQuote?: React.ReactNode;
  reviewsSection?: React.ReactNode;
}

type AccordionKey = "details" | "delivery" | "care";

function Accordion({
  id,
  title,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <div className="border-t border-border">
      <button
        type="button"
        id={`${id}-button`}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={onToggle}
        className="flex min-h-[52px] w-full items-center justify-between gap-4 py-4 text-left text-[11px] text-charcoal"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-charcoal transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <m.div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-button`}
        initial={false}
        animate={
          reduce
            ? { height: open ? "auto" : 0, opacity: open ? 1 : 0 }
            : { height: open ? "auto" : 0, opacity: open ? 1 : 0 }
        }
        transition={{ duration: 0.3, ease: EASE }}
        className="overflow-hidden"
      >
        <div className="pb-5 text-sm leading-7 text-muted-foreground">{children}</div>
      </m.div>
    </div>
  );
}

export function ProductDetail({
  product,
  related,
  proof,
  reviews,
  reviewSummary,
  ratingLink,
  featuredQuote,
  reviewsSection,
}: ProductDetailProps) {
  const router = useRouter();
  const { t, locale } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [openAccordion, setOpenAccordion] = useState<AccordionKey>("details");
  const [showSizeError, setShowSizeError] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeShake, setSizeShake] = useState(0);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [liveViews, setLiveViews] = useState({
    productId: product._id,
    count: proof.viewsLastHour,
  });
  const viewsLastHour = liveViews.productId === product._id ? liveViews.count : proof.viewsLastHour;
  const ensureItem = useCartStore((s) => s.ensureItem);
  const liked = useWishlistStore((s) => s.ids.includes(product._id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const wishlistHydrated = useWishlistHydrated();
  const heartFilled = wishlistHydrated && liked;
  const addFeedback = useAddFeedback(2000);
  const inlineCtaRef = useRef<HTMLDivElement>(null);
  const sizeGridRef = useRef<HTMLDivElement>(null);
  const sizeGuideTriggerRef = useRef<HTMLButtonElement>(null);
  const sizeGuidePanelRef = useRef<HTMLDivElement>(null);

  const closeSizeGuide = useCallback(() => setShowSizeGuide(false), []);
  const { dialogProps: sizeGuideDialogProps } = useOverlay({
    open: showSizeGuide,
    onClose: closeSizeGuide,
    panelRef: sizeGuidePanelRef,
    triggerRef: sizeGuideTriggerRef,
  });

  useEffect(() => {
    trackMetaEvent("ViewContent", {
      content_ids: [product._id],
      content_type: "product",
      content_name: product.name,
      value: product.price,
      currency: "MAD",
    });
  }, [product._id, product.name, product.price]);

  useEffect(() => {
    const refreshViews = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/products/${product._id}/views`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data?.viewsLastHour === "number") {
          setLiveViews({ productId: product._id, count: data.viewsLastHour });
        }
      } catch {
        // Keep the last known count if a refresh fails.
      }
    };
    const interval = window.setInterval(refreshViews, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refreshViews();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [product._id]);

  useEffect(() => {
    if (!SHOW_RECENTLY_VIEWED) return;
    trackRecentlyViewed({
      _id: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.coverImage || product.images?.[0] || "",
    });
  }, [product._id, product.slug, product.name, product.price, product.coverImage, product.images]);

  useEffect(() => {
    const el = inlineCtaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const pastGallery = window.scrollY > window.innerHeight * 0.35;
        setShowStickyBar(!entry.isIntersecting && pastGallery);
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hasColors = product.colors && product.colors.length > 0;
  const activeColor = hasColors ? product.colors[selectedColorIdx] : null;
  const displayImages =
    activeColor && activeColor.images.length > 0 ? activeColor.images : product.images || [];
  const allSizes = hasColors
    ? [...new Set(product.colors.flatMap((c) => c.sizes))]
    : product.sizes || [];
  const stock = product.stock;

  const isSizeAvailable = (size: string) => {
    if (hasColors && !activeColor?.sizes.includes(size)) return false;
    if (!stock) return true;
    return (stock[size] ?? 0) > 0;
  };
  const colorInStock = (sizes: string[]) => {
    if (!stock || sizes.length === 0) return true;
    return sizes.some((s) => (stock[s] ?? 0) > 0);
  };
  const soldOut = allSizes.length > 0 && !allSizes.some(isSizeAvailable);
  const selectedStock = selectedSize && stock ? stock[selectedSize] : undefined;
  const lowStock =
    typeof selectedStock === "number" && selectedStock > 0 && selectedStock <= LOW_STOCK_THRESHOLD
      ? selectedStock
      : null;

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212631604905";
  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I have a question about ${product.name}`)}`;
  const craftHrefValue = craftLinkFor(product);

  const triggerSizeError = () => {
    setShowSizeError(true);
    setSizeShake((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      sizeGridRef.current?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "center",
      });
    }
  };

  const handleToggleWishlist = async () => {
    const willLike = toggleWishlist(product._id);
    try {
      const res = await fetch(`/api/products/${product._id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: willLike ? "like" : "unlike" }),
      });
      if (!res.ok) toggleWishlist(product._id);
    } catch {
      toggleWishlist(product._id);
    }
  };

  const addCurrentToCart = () => {
    ensureItem({
      productId: product._id,
      name: product.name,
      price: product.price,
      size: selectedSize || "One Size",
      image: displayImages[0] || "",
    });
    trackMetaEvent("AddToCart", {
      content_ids: [product._id],
      content_type: "product",
      content_name: product.name,
      num_items: 1,
      value: product.price,
      currency: "MAD",
    });
  };

  const flyToBag = () => {
    if (reduce) return;
    const source = document.querySelector('[data-pdp-main-image="true"]') as HTMLElement | null;
    const targets = Array.from(document.querySelectorAll("[data-cart-target]")) as HTMLElement[];
    const target = targets.find((el) => el.offsetParent !== null) || targets[0];
    if (!source || !target) return;
    const sRect = source.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const clone = document.createElement("img");
    clone.src = displayImages[0] || "";
    clone.alt = "";
    clone.setAttribute("aria-hidden", "true");
    clone.style.position = "fixed";
    clone.style.left = sRect.left + "px";
    clone.style.top = sRect.top + "px";
    clone.style.width = sRect.width + "px";
    clone.style.height = sRect.height + "px";
    clone.style.objectFit = "cover";
    clone.style.borderRadius = "2px";
    clone.style.zIndex = "9999";
    clone.style.pointerEvents = "none";
    clone.style.opacity = "0.9";
    document.body.appendChild(clone);
    const dx = tRect.left + tRect.width / 2 - (sRect.left + sRect.width / 2);
    const dy = tRect.top + tRect.height / 2 - (sRect.top + sRect.height / 2);
    const anim = clone.animate(
      [
        { transform: "translate(0px,0px) scale(1)", opacity: 0.9 },
        {
          transform: `translate(${dx * 0.5}px,${dy - 80}px) scale(0.45)`,
          opacity: 0.7,
          offset: 0.6,
        },
        { transform: `translate(${dx}px,${dy}px) scale(0.18)`, opacity: 0.2 },
      ],
      { duration: 600, easing: "cubic-bezier(0.25,0.1,0.25,1)", fill: "forwards" }
    );
    anim.onfinish = () => clone.remove();
  };

  const handleAddToCart = () => {
    if (soldOut) return;
    if (allSizes.length > 0 && !selectedSize) {
      triggerSizeError();
      return;
    }
    addCurrentToCart();
    flyToBag();
    addFeedback.trigger();
  };

  const handleBuyNow = () => {
    if (soldOut) return;
    if (allSizes.length > 0 && !selectedSize) {
      triggerSizeError();
      return;
    }
    addCurrentToCart();
    router.push("/checkout");
  };

  const accordionItems: { key: AccordionKey; title: string; content: React.ReactNode }[] = [
    {
      key: "details",
      title: t("product.detailsTitle"),
      content: (
        <>
          <p>{product.description}</p>
          <p className="mt-3">
            {t("product.category")}: {product.category}
          </p>
        </>
      ),
    },
    {
      key: "delivery",
      title: t("product.deliveryReturns"),
      content: <p>{t("product.deliveryInfo")}</p>,
    },
    { key: "care", title: t("product.care"), content: <p>{t("product.careInfo")}</p> },
  ];

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: product.name,
                description: product.description,
                image: displayImages,
                url: `https://lyzane.ma/shop/${product.slug || product._id}`,
                brand: { "@type": "Brand", name: "Lyzane", url: "https://lyzane.ma" },
                offers: {
                  "@type": "Offer",
                  url: `https://lyzane.ma/shop/${product.slug || product._id}`,
                  priceCurrency: "MAD",
                  price: product.price,
                  availability: soldOut
                    ? "https://schema.org/OutOfStock"
                    : "https://schema.org/InStock",
                  seller: { "@type": "Organization", name: "Lyzane" },
                },
                category: product.category,
                ...(reviewSummary.count >= REVIEW_MIN_COUNT
                  ? {
                      aggregateRating: {
                        "@type": "AggregateRating",
                        ratingValue: Number(reviewSummary.average.toFixed(1)),
                        reviewCount: String(reviewSummary.count),
                      },
                      review: reviews.slice(0, 5).map((r) => ({
                        "@type": "Review",
                        author: { "@type": "Person", name: r.customerName },
                        datePublished: r.createdAt.slice(0, 10),
                        reviewBody: r.text,
                        reviewRating: {
                          "@type": "Rating",
                          ratingValue: String(r.rating),
                          bestRating: "5",
                        },
                      })),
                    }
                  : {}),
              }),
            }}
          />

          <main className="bg-cream pb-28 md:pb-16">
            <div className="mx-auto max-w-[1400px] px-4 pt-24 md:px-8 md:pt-28 lg:px-12">
              <nav
                aria-label={t("common.breadcrumb")}
                className="mb-6 flex items-center gap-2 text-[11px] text-muted-foreground"
              >
                <Link href="/shop" className="transition-colors hover:text-charcoal">
                  {t("product.breadcrumbShop")}
                </Link>
                <span aria-hidden="true">/</span>
                <Link
                  href={`/shop?category=${encodeURIComponent(product.category)}`}
                  className="transition-colors hover:text-charcoal"
                >
                  {product.category}
                </Link>
                <span aria-hidden="true">/</span>
                <span className="truncate text-charcoal/70">{product.name}</span>
              </nav>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
                <div className="min-w-0">
                  <div className="relative">
                    <ProductGallery images={displayImages} name={product.name} />
                    <div className="absolute right-4 top-4 z-10 md:hidden">
                      <HeartButton
                        liked={heartFilled}
                        onToggle={() => void handleToggleWishlist()}
                        label={t("product.toggleWishlist")}
                        size="md"
                        className="bg-cream/92 backdrop-blur-sm border-cream/60"
                      />
                    </div>
                  </div>
                </div>

                <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-brass-ink">{product.category}</p>
                    {ratingLink}
                  </div>
                  <h1 className="mt-4 font-heading text-4xl leading-[1.05] text-charcoal lg:text-5xl">
                    {product.name}
                  </h1>
                  <div className="mt-4 flex items-baseline gap-3">
                    <p className="text-xl text-charcoal">{product.price} DH</p>
                    {soldOut && (
                      <p className="text-[11px] text-burgundy">{t("product.outOfStock")}</p>
                    )}
                  </div>

                  {featuredQuote}

                  {(SHOW_FREE_DELIVERY_CLAIM || RETURN_DAYS > 0) && (
                    <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-y border-border py-4 text-[10px] text-muted-foreground">
                      {SHOW_FREE_DELIVERY_CLAIM && (
                        <span className="inline-flex items-center gap-2">
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("product.freeDeliveryOver").replace(
                            "{threshold}",
                            String(FREE_DELIVERY_THRESHOLD)
                          )}
                        </span>
                      )}
                      {RETURN_DAYS > 0 && (
                        <span className="inline-flex items-center gap-2">
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("product.returnsDays").replace("{days}", String(RETURN_DAYS))}
                        </span>
                      )}
                    </div>
                  )}

                  {(() => {
                    const fmt = new Intl.NumberFormat(locale);
                    const items: { key: string; text: string; dot?: boolean }[] = [];
                    if (viewsLastHour > 0) {
                      items.push({
                        key: "vh",
                        text: t("product.viewedLastHour").replace("{n}", fmt.format(viewsLastHour)),
                        dot: true,
                      });
                    } else if ((product.viewCount ?? 0) >= PROOF_MIN_LIFETIME_VIEWS)
                      items.push({
                        key: "vt",
                        text: t("product.viewedTimes").replace(
                          "{n}",
                          fmt.format(product.viewCount ?? 0)
                        ),
                      });
                    if ((product.likeCount ?? 0) >= PROOF_MIN_SAVES)
                      items.push({
                        key: "s",
                        text: t("product.savedTimes").replace(
                          "{n}",
                          fmt.format(product.likeCount ?? 0)
                        ),
                      });
                    if (proof.sold30d >= PROOF_MIN_SOLD_30D)
                      items.push({
                        key: "sold",
                        text: t("product.soldThisMonth").replace("{n}", fmt.format(proof.sold30d)),
                      });
                    if (items.length === 0) return null;
                    return (
                      <div
                        className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"
                        aria-label="Product proof"
                      >
                        {items.map((item) => (
                          <span key={item.key} className="inline-flex items-center gap-2">
                            {item.dot ? (
                              <span
                                className="inline-block h-1.5 w-1.5 rounded-full bg-brass animate-pulse"
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="inline-block h-1 w-1 rounded-full bg-charcoal/30"
                                aria-hidden="true"
                              />
                            )}
                            <span>{item.text}</span>
                          </span>
                        ))}
                      </div>
                    );
                  })()}

                  <p className="mt-4 text-xs text-muted-foreground">
                    {t("product.handStitchedInFez")}
                  </p>

                  {hasColors && product.colors.length > 1 && (
                    <div className="mt-8">
                      <p className="text-[11px] text-charcoal">
                        {t("product.color")}{" "}
                        <span className="text-muted-foreground">/ {activeColor?.name}</span>
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3">
                        {product.colors.map((color, i) => {
                          const isActive = selectedColorIdx === i;
                          const selectable = color.images.length > 0 && colorInStock(color.sizes);
                          return (
                            <button
                              key={`${color.name}-${i}`}
                              type="button"
                              onClick={() => {
                                if (!selectable) return;
                                setSelectedColorIdx(i);
                                setSelectedSize("");
                                setShowSizeError(false);
                              }}
                              disabled={!selectable}
                              aria-label={color.name}
                              aria-pressed={isActive}
                              title={color.name}
                              className={`relative h-11 w-11 rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${isActive ? "ring-2 ring-charcoal ring-offset-2 ring-offset-cream" : "border-border hover:border-charcoal/40"} ${!selectable ? "opacity-35 cursor-not-allowed" : ""}`}
                            >
                              <span
                                className="absolute inset-0.5 rounded-full"
                                style={{ backgroundColor: color.hex }}
                              />
                              {!selectable && (
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <span className="absolute h-px w-[130%] -rotate-45 bg-charcoal/50" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {allSizes.length > 0 && (
                    <div className="mt-8" ref={sizeGridRef}>
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-[11px] text-charcoal">{t("product.size")}</p>
                        <button
                          ref={sizeGuideTriggerRef}
                          type="button"
                          onClick={() => setShowSizeGuide(true)}
                          className="inline-flex min-h-11 items-center text-[11px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                        >
                          {t("product.sizeGuide")}
                        </button>
                      </div>
                      {SHOW_SIZE_HELPER && (
                        <SizeHelper
                          availableSizes={allSizes.filter(isSizeAvailable)}
                          selectedSize={selectedSize}
                          onSelect={(s) => {
                            setSelectedSize(s);
                            setShowSizeError(false);
                          }}
                        />
                      )}
                      <m.div
                        key={sizeShake}
                        animate={sizeShake > 0 && !reduce ? { x: [0, 6, -6, 4, -4, 0] } : { x: 0 }}
                        transition={{ duration: 0.3 }}
                        className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6"
                      >
                        {allSizes.map((size) => {
                          const available = isSizeAvailable(size);
                          const selected = selectedSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              disabled={!available}
                              aria-pressed={selected}
                              aria-label={
                                available
                                  ? t("product.sizeOption").replace("{size}", size)
                                  : t("product.sizeUnavailable").replace("{size}", size)
                              }
                              onClick={() => {
                                if (!available) return;
                                setSelectedSize(size);
                                setShowSizeError(false);
                              }}
                              className={`h-[52px] border text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${
                                !available
                                  ? "cursor-not-allowed border-border bg-charcoal/[0.04] text-charcoal/30 line-through"
                                  : selected
                                    ? "border-charcoal bg-charcoal/[0.04] text-charcoal"
                                    : showSizeError
                                      ? "border-burgundy/50 text-charcoal hover:border-charcoal"
                                      : "border-border bg-white text-charcoal hover:border-charcoal"
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </m.div>
                      <div className="mt-3 min-h-5" aria-live="polite">
                        {showSizeError && !selectedSize && (
                          <p role="alert" className="text-xs text-burgundy">
                            {t("product.selectSize")}
                          </p>
                        )}
                        {!showSizeError && lowStock && selectedSize && (
                          <p className="text-xs text-brass-ink">
                            {t("product.lowStock")
                              .replace("{count}", String(lowStock))
                              .replace("{size}", selectedSize)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div ref={inlineCtaRef} className="mt-8 space-y-3">
                    <div className="flex gap-3">
                      <AddToBagButton
                        onClick={handleAddToCart}
                        disabled={soldOut}
                        isAdded={addFeedback.isAdded}
                        idleLabel={t("product.addToBag")}
                        addedLabel={t("product.addedToBag")}
                        className="flex-1"
                      />
                      <div className="hidden md:block">
                        <HeartButton
                          liked={heartFilled}
                          onToggle={() => void handleToggleWishlist()}
                          label={t("product.toggleWishlist")}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      disabled={soldOut}
                      className="h-[52px] w-full border border-charcoal text-[11px] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-cream disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      {t("product.buyNow")}
                    </button>
                  </div>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-charcoal"
                  >
                    {t("product.whatsappQuestion")}{" "}
                    <span className="ms-1 text-charcoal">{t("product.whatsappLink")}</span>
                  </a>

                  {craftHrefValue && (
                    <TransitionLink
                      href={craftHrefValue}
                      className="mt-4 inline-flex min-h-[44px] items-center border border-charcoal/25 px-5 text-[11px] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      {t("product.changeLeather")}
                    </TransitionLink>
                  )}

                  {allSizes.length > 0 && selectedSize && !isSizeAvailable(selectedSize) && (
                    <a
                      href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, please notify me when ${product.name} (size ${selectedSize}) is back in stock.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex min-h-11 items-center text-sm text-burgundy underline decoration-burgundy/30 underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      {t("product.notifyWhatsApp")}
                    </a>
                  )}

                  {(() => {
                    const lines: string[] = [];
                    if (PAY_ON_DELIVERY) lines.push(t("product.payOnDelivery"));
                    if (RETURN_DAYS > 0)
                      lines.push(t("product.returnsDays").replace("{days}", String(RETURN_DAYS)));
                    if (SHOW_FREE_DELIVERY_CLAIM)
                      lines.push(
                        t("product.freeDeliveryOver").replace(
                          "{threshold}",
                          String(FREE_DELIVERY_THRESHOLD)
                        )
                      );
                    if (SHOW_DELIVERY_WINDOW) lines.push(t("product.deliveredIn"));
                    if (WHATSAPP_CONFIRM_BEFORE_SHIP) lines.push(t("product.confirmedOnWhatsApp"));
                    return (
                      <div className="mt-6 border border-border bg-[#faf7f2] px-4 py-4">
                        <ul className="space-y-2 text-xs text-muted-foreground">
                          {lines.map((line) => (
                            <li key={line} className="flex items-start gap-2">
                              <span
                                className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass"
                                aria-hidden="true"
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}

                  <div className="mt-8 border-b border-border">
                    {accordionItems.map((item) => (
                      <Accordion
                        key={item.key}
                        id={`pdp-${item.key}`}
                        title={item.title}
                        open={openAccordion === item.key}
                        onToggle={() =>
                          setOpenAccordion((prev) =>
                            prev === item.key ? ("" as AccordionKey) : item.key
                          )
                        }
                      >
                        {item.content}
                      </Accordion>
                    ))}
                  </div>
                </div>
              </div>

              {reviewsSection}

              {related.length > 0 && (
                <div className="mt-20 border-t border-border pt-12">
                  <h2 className="font-heading text-2xl text-charcoal md:text-3xl">
                    {t("product.youMayAlsoLike")}
                  </h2>
                  <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                    {related.map((rp) => (
                      <Link
                        key={rp._id}
                        href={`/shop/${rp.slug || rp._id}`}
                        className="group block"
                      >
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f2ed]">
                          {rp.images[0] ? (
                            <Image
                              src={rp.images[0]}
                              alt={rp.name}
                              fill
                              sizes="(max-width: 768px) 50vw, 25vw"
                              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center font-heading text-4xl text-muted-foreground/40">
                              M
                            </div>
                          )}
                        </div>
                        <div className="mt-3">
                          <h3 className="text-sm text-charcoal transition-colors group-hover:text-brass-ink">
                            {rp.name}
                          </h3>
                          <p className="mt-1 text-sm text-muted-foreground">{rp.price} DH</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {SHOW_RECENTLY_VIEWED && <RecentlyViewed currentId={product._id} />}
            </div>
          </main>

          {/* Mobile sticky bar */}
          <div
            className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-cream/[0.96] px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-sm transition-transform duration-300 md:hidden ${showStickyBar && !showSizeGuide ? "translate-y-0" : "translate-y-full"}`}
            aria-hidden={!showStickyBar || showSizeGuide}
          >
            <div className="mx-auto flex max-w-[1400px] items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-charcoal">{product.price} DH</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {selectedSize ? `${t("product.size")} ${selectedSize}` : t("product.selectSize")}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={soldOut}
                className="h-[52px] min-w-[180px] flex-1 bg-charcoal px-5 text-[11px] text-cream transition-colors hover:bg-brass-dark disabled:opacity-40"
              >
                {addFeedback.isAdded ? t("product.addedToBag") : t("product.addToBag")}
              </button>
            </div>
          </div>

          {/* Size guide modal */}
          {showSizeGuide &&
            typeof document !== "undefined" &&
            createPortal(
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <button
                  type="button"
                  className="absolute inset-0 bg-charcoal/50"
                  aria-label={t("product.closeSizeGuide")}
                  onClick={closeSizeGuide}
                />
                <div
                  ref={sizeGuidePanelRef}
                  {...sizeGuideDialogProps}
                  aria-labelledby="size-guide-title"
                  className="relative z-[1] max-h-[90vh] w-full max-w-2xl overflow-y-auto overscroll-contain bg-cream"
                >
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <h3 id="size-guide-title" className="text-[11px] text-charcoal">
                      {t("product.sizeGuide")}
                    </h3>
                    <button
                      type="button"
                      onClick={closeSizeGuide}
                      aria-label={t("product.closeSizeGuide")}
                      className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      <span aria-hidden="true" className="text-2xl leading-none">
                        &times;
                      </span>
                    </button>
                  </div>
                  <div className="p-4">
                    <Image
                      src="/images/guide_size.PNG"
                      alt="Size guide"
                      width={1536}
                      height={1024}
                      className="h-auto w-full"
                    />
                  </div>
                </div>
              </div>,
              document.body
            )}
        </>
      </MotionConfig>
    </LazyMotion>
  );
}
