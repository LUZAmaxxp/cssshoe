"use client";

import Image from "next/image";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Heart, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useCartStore } from "@/stores/cart";
import { useWishlistStore, useWishlistHydrated } from "@/stores/wishlist";
import { useLocale } from "@/i18n/context";
import { trackMetaEvent } from "@/lib/meta-pixel";

interface ProductCardProps {
  _id: string;
  slug?: string;
  name: string;
  price: number;
  coverImage?: string;
  images: string[];
  category: string;
  likeCount: number;
  sizes: string[];
}

export function ProductCard({
  _id,
  slug,
  name,
  price,
  coverImage,
  images,
  category,
  likeCount,
  sizes,
}: ProductCardProps) {
  const displayImage = coverImage || images[0] || "";
  const href = `/shop/${slug || _id}`;
  const [likes, setLikes] = useState(likeCount);
  const [selectedSize, setSelectedSize] = useState("");
  const [showActions, setShowActions] = useState(false);
  const [added, setAdded] = useState(false);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const liked = useWishlistStore((s) => s.ids.includes(_id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const hydrated = useWishlistHydrated();
  const { t } = useLocale();

  const heartFilled = hydrated && liked;

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const willLike = toggleWishlist(_id);
    try {
      const res = await fetch(`/api/products/${_id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: willLike ? "like" : "unlike" }),
      });
      if (res.ok) {
        const data = await res.json();
        setLikes(data.likeCount);
      } else {
        toggleWishlist(_id); // roll back on failure
      }
    } catch {
      toggleWishlist(_id); // roll back on failure
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (sizes.length > 0 && !selectedSize) {
      setShowActions(true);
      return;
    }

    ensureItem({
      productId: _id,
      name,
      price,
      size: selectedSize || "One Size",
      image: displayImage,
    });

    trackMetaEvent("AddToCart", {
      content_ids: [_id],
      content_type: "product",
      content_name: name,
      num_items: 1,
      value: price,
      currency: "MAD",
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="group block">
      <div className="relative aspect-square overflow-hidden bg-muted lz-zoom" data-cursor="View">
        <TransitionLink href={href} className="absolute inset-0">
          {displayImage ? (
            <Image
              src={displayImage}
              alt={name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-4xl font-heading">
              M
            </div>
          )}
        </TransitionLink>

        <button
          onClick={handleLike}
          className="absolute top-2 right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/85 backdrop-blur-sm opacity-100 transition-opacity focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 md:opacity-0 md:group-hover:opacity-100"
          aria-label={heartFilled ? t("shop.unlike") : t("shop.like")}
          aria-pressed={heartFilled}
        >
          <Heart
            className={`h-4 w-4 ${heartFilled ? "fill-burgundy text-burgundy" : "text-muted-foreground"}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="mt-2 md:mt-3">
        <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-wider">
          {category}
        </p>
        <TransitionLink href={href}>
          <h3 className="text-sm font-medium mt-1 hover:text-brass-ink transition-colors line-clamp-1">{name}</h3>
        </TransitionLink>

        {/* Price + Likes row */}
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-sm font-medium">{price} DH</p>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Heart className="w-3 h-3" />
            {likes}
          </span>
        </div>

        {/* Size selector + Add to Cart */}
        <div className="mt-2 md:mt-3 space-y-2">
          {sizes.length > 0 && !selectedSize && showActions ? (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{t("shop.selectSize")}</p>
              <div className="flex flex-wrap gap-1">
                {sizes.map((size) => (
                  <button
                    key={size}
                    onClick={(e) => { e.preventDefault(); setSelectedSize(size); }}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center border border-border bg-white px-2 text-[10px] text-charcoal transition-colors hover:border-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              className={`flex min-h-11 w-full items-center justify-center gap-1.5 px-3 py-2.5 text-[10px] uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${
                added
                  ? "bg-green-700 text-white"
                  : "border border-charcoal text-charcoal hover:bg-charcoal hover:text-white"
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              {added ? t("shop.added") : t("shop.addToCart")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
