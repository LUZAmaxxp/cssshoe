"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { useCartStore } from "@/stores/cart";
import { useWishlistStore, useWishlistHydrated } from "@/stores/wishlist";
import { useLocale } from "@/i18n/context";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { ShoppingBag, Heart, ChevronDown, Truck, Info, RefreshCw } from "lucide-react";
import type { Product, ShopProduct } from "@/lib/types";

interface ProductDetailProps {
  product: Product;
  related: ShopProduct[];
}

export function ProductDetail({ product, related }: ProductDetailProps) {
  const router = useRouter();
  const { t } = useLocale();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [showSizeError, setShowSizeError] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [added, setAdded] = useState(false);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const liked = useWishlistStore((s) => s.ids.includes(product._id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const wishlistHydrated = useWishlistHydrated();
  const heartFilled = wishlistHydrated && liked;

  // Meta: product viewed. Fires once per mounted product (a client-side
  // navigation to another slug remounts the component with a new id).
  useEffect(() => {
    trackMetaEvent("ViewContent", {
      content_ids: [product._id],
      content_type: "product",
      content_name: product.name,
      value: product.price,
      currency: "MAD",
    });
  }, [product._id, product.name, product.price]);

  const handleToggleWishlist = async () => {
    const willLike = toggleWishlist(product._id);
    try {
      const res = await fetch(`/api/products/${product._id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: willLike ? "like" : "unlike" }),
      });
      if (!res.ok) toggleWishlist(product._id); // roll back on failure
    } catch {
      toggleWishlist(product._id); // roll back on failure
    }
  };

  const hasColors = product.colors && product.colors.length > 0;
  const activeColor = hasColors ? product.colors[selectedColorIdx] : null;

  const displayImages = activeColor && activeColor.images.length > 0
    ? activeColor.images
    : product.images || [];

  const allSizes = hasColors
    ? [...new Set(product.colors.flatMap((c) => c.sizes))]
    : product.sizes || [];

  // Absent stock map = inventory not tracked (always available).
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

  // No purchasable size in the current color context.
  const soldOut = allSizes.length > 0 && !allSizes.some(isSizeAvailable);

  const handleAddToCart = () => {
    if (soldOut) return;
    if (allSizes.length > 0 && !selectedSize) {
      setShowSizeError(true);
      return;
    }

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

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (soldOut) return;
    if (allSizes.length > 0 && !selectedSize) {
      setShowSizeError(true);
      return;
    }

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

    router.push("/checkout");
  };

  return (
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
            brand: {
              "@type": "Brand",
              name: "Lyzane",
              url: "https://lyzane.ma",
            },
            offers: {
              "@type": "Offer",
              url: `https://lyzane.ma/shop/${product.slug || product._id}`,
              priceCurrency: "MAD",
              price: product.price,
              availability: soldOut
                ? "https://schema.org/OutOfStock"
                : "https://schema.org/InStock",
              seller: {
                "@type": "Organization",
                name: "Lyzane",
              },
            },
            category: product.category,
            aggregateRating: product.likeCount > 0 ? {
              "@type": "AggregateRating",
              ratingValue: "4.8",
              reviewCount: String(product.likeCount),
            } : undefined,
          }),
        }}
      />
      <main className="pt-16 md:pt-20">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_0.85fr] gap-0">
          {/* Left: Image */}
          <div className="w-full bg-[#f5f5f5] h-[45vh] md:h-[55vh] overflow-hidden flex items-center justify-center md:self-center">
            <ProductGallery images={displayImages} name={product.name} />
          </div>

          {/* Right: Info */}
          <div className="p-5 md:p-8 lg:p-12 flex flex-col">
            {/* Name & Price */}
            <h1 className="text-xl md:text-3xl font-heading text-charcoal">
              {product.name}
            </h1>
            <p className="text-lg md:text-xl text-charcoal mt-1.5 md:mt-2">{product.price} DH</p>
            {soldOut && (
              <p className="text-[11px] tracking-widest uppercase text-burgundy mt-1">
                {t("product.outOfStock")}
              </p>
            )}

            {/* Trust icons */}
            <div className="flex gap-4 mt-3 md:mt-4 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />Free delivery
              </span>
              <span className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" />14-day returns
              </span>
            </div>

            <div className="border-t border-border mt-6 pt-6">
              {/* Color selector */}
              {hasColors && product.colors.length > 1 && (
                <div className="mb-6">
                  <p className="text-xs tracking-wider uppercase text-charcoal mb-3">
                    {t("product.color")} : <span className="font-medium">{activeColor?.name}</span>
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {product.colors.map((color, i) => {
                      const isActive = selectedColorIdx === i;
                      const hasStock = color.images.length > 0;
                      const inStock = colorInStock(color.sizes);
                      const selectable = hasStock && inStock;
                      return (
                        <button
                          key={i}
                          onClick={() => {
                            if (!selectable) return;
                            setSelectedColorIdx(i);
                            setSelectedSize("");
                            setShowSizeError(false);
                          }}
                          title={selectable ? color.name : `${color.name} — Unavailable`}
                          className={`relative w-9 h-9 rounded-full transition-all ${
                            isActive
                              ? "ring-2 ring-offset-2 ring-charcoal"
                              : "hover:ring-2 hover:ring-offset-1 hover:ring-charcoal/30"
                          } ${!selectable ? "opacity-40" : ""}`}
                          disabled={!selectable}
                        >
                          <span
                            className="absolute inset-0 rounded-full"
                            style={{ backgroundColor: color.hex }}
                          />
                          {!selectable && (
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="w-[120%] h-[1.5px] bg-red-600 -rotate-45 absolute" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size chips */}
              {allSizes.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs tracking-wider uppercase text-charcoal">{t("product.size")}</p>
                    <button onClick={() => setShowSizeGuide(true)} className="text-xs text-brass hover:underline">+ {t("product.sizeGuide")}</button>
                  </div>
                  <div className="flex gap-2">
                    {allSizes.map((size) => {
                      const available = isSizeAvailable(size);
                      return (
                        <button
                          key={size}
                          onClick={() => {
                            if (!available) return;
                            setSelectedSize(size);
                            setShowSizeError(false);
                          }}
                          disabled={!available}
                          title={available ? undefined : `${size} — unavailable`}
                          className={`w-10 h-10 text-sm border transition-colors relative ${
                            !available
                              ? "border-border bg-charcoal/15 text-charcoal/30 cursor-not-allowed"
                              : selectedSize === size
                              ? "border-charcoal bg-charcoal text-cream"
                              : "border-border bg-white text-charcoal hover:border-charcoal"
                          }`}
                        >
                          {size}
                          {!available && (
                            <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <span className="w-full h-px bg-charcoal/30 -rotate-[30deg] absolute" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {showSizeError && allSizes.length > 0 && !selectedSize && (
                    <p className="text-xs text-burgundy mt-2">Select a size to continue</p>
                  )}
                </div>
              )}

              {/* CTA buttons */}
              <div className="flex gap-2 sm:gap-3 mb-4 md:mb-6">
                <button
                  onClick={handleAddToCart}
                  disabled={soldOut}
                  className="flex-1 flex items-center justify-center gap-2 py-3 text-xs tracking-widest uppercase bg-charcoal text-cream hover:bg-brass hover:text-charcoal transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-charcoal disabled:hover:text-cream"
                >
                  <ShoppingBag className="w-4 h-4" /> {added ? t("product.addedToCart") : t("product.addToCart")}
                </button>
                <button
                  onClick={handleToggleWishlist}
                  aria-label={t("product.toggleWishlist")}
                  aria-pressed={heartFilled}
                  className={`w-11 h-11 sm:w-12 sm:h-12 border flex items-center justify-center transition-colors flex-shrink-0 ${
                    heartFilled
                      ? "border-burgundy text-burgundy bg-burgundy/5"
                      : "border-charcoal text-charcoal hover:bg-charcoal hover:text-cream"
                  }`}
                >
                  <Heart className={`w-5 h-5 ${heartFilled ? "fill-current" : ""}`} />
                </button>
              </div>

              {/* Buy Now */}
              <button
                onClick={handleBuyNow}
                disabled={soldOut}
                className="w-full py-3 text-xs tracking-widest uppercase border border-charcoal text-charcoal hover:bg-charcoal hover:text-cream transition-colors mb-4 md:mb-6 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-charcoal"
              >
                {t("product.buyNow")}
              </button>

              {/* Description - editorial style */}
              <p className="text-xs text-muted-foreground italic leading-relaxed mb-6">
                {t("product.editorialDesc")}
              </p>
            </div>

            {/* Expandable: Product Details */}
            <div className="border-t border-border">
              <button
                onClick={() => setDetailsOpen(!detailsOpen)}
                className="w-full flex items-center justify-between py-4 text-xs tracking-wider uppercase text-charcoal"
              >
                <span className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-charcoal" />
                  {t("product.details")}
                </span>
                <ChevronDown className={`w-4 h-4 text-charcoal transition-transform ${detailsOpen ? "rotate-180" : ""}`} />
              </button>
              {detailsOpen && (
                <div className="pb-4 text-sm text-muted-foreground leading-relaxed">
                  <p>{product.description}</p>
                  <p className="mt-2">{t("product.category")}: {product.category}</p>
                </div>
              )}
            </div>

            {/* Expandable: Delivery */}
            <div className="border-t border-border">
              <button
                onClick={() => setDeliveryOpen(!deliveryOpen)}
                className="w-full flex items-center justify-between py-4 text-xs tracking-wider uppercase text-charcoal"
              >
                <span className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-charcoal" />
                  {t("product.delivery")}
                </span>
                <ChevronDown className={`w-4 h-4 text-charcoal transition-transform ${deliveryOpen ? "rotate-180" : ""}`} />
              </button>
              {deliveryOpen && (
                <div className="pb-4 text-sm text-muted-foreground leading-relaxed">
                  <p>{t("product.deliveryInfo")}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="px-6 md:px-10 lg:px-14 py-16">
            <h2 className="text-xl font-heading text-charcoal mb-6">{t("product.youMayAlsoLike")}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((rp) => (
                <Link
                  key={rp._id}
                  href={`/shop/${rp.slug || rp._id}`}
                  className="group"
                >
                  <div className="relative aspect-square bg-[#f5f5f5] overflow-hidden mb-3">
                    {rp.images[0] && (
                      <Image
                        src={rp.images[0]}
                        alt={rp.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                  </div>
                  <h3 className="text-sm font-medium text-charcoal group-hover:text-brass transition-colors">
                    {rp.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">{rp.price} DH</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4" onClick={() => setShowSizeGuide(false)}>
          <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h3 className="text-sm tracking-wider uppercase text-charcoal">{t("product.sizeGuide")}</h3>
              <button onClick={() => setShowSizeGuide(false)} aria-label="Close size guide" className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-charcoal transition-colors">&times;</button>
            </div>
            <div className="p-4">
              <Image
                src="/images/guide_size.PNG"
                alt="Size Guide"
                width={1536}
                height={1024}
                className="w-full h-auto"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
