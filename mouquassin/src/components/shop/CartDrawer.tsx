"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCartStore, type CartItem } from "@/stores/cart";
import { X, Minus, Plus } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  AnimatePresence,
  useReducedMotion,
  useDragControls,
} from "motion/react";
import { useLocale } from "@/i18n/context";
import { Button } from "@/components/ui/Button";
import { FREE_DELIVERY_THRESHOLD, WHATSAPP_CONFIRM_BEFORE_SHIP } from "@/lib/store-config";
import { drawerSpring, EASE } from "@/lib/motion";
import { FreeDeliveryProgress } from "@/components/motion/FreeDeliveryProgress";
import { useOverlay } from "@/components/ui/useOverlay";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

type PendingRemoval = { item: CartItem; index: number };

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const totalItems = useCartStore((s) => s.totalItems);
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const desktopPanelRef = useRef<HTMLDivElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const [pending, setPending] = useState<PendingRemoval | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { dialogProps } = useOverlay({
    open,
    onClose,
    panelRef: [desktopPanelRef, mobilePanelRef],
  });

  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    if (!open && pending) setPending(null);
  }

  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    },
    []
  );

  const scheduleRemove = (item: CartItem, index: number) => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    removeItem(item.productId, item.size);
    setPending({ item, index });
    undoTimer.current = setTimeout(() => setPending(null), 4000);
  };

  const undoRemove = () => {
    if (!pending) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    // restore by ensuring then setting quantity
    ensureItem({
      productId: pending.item.productId,
      name: pending.item.name,
      price: pending.item.price,
      size: pending.item.size,
      image: pending.item.image,
    });
    if (pending.item.quantity > 1) {
      // ensureItem sets qty 1 only when missing; we need original qty
      updateQuantity(pending.item.productId, pending.item.size, pending.item.quantity);
    }
    setPending(null);
  };

  const count = totalItems();
  const total = totalPrice();
  const title = t("cart.yourBagCount").replace("{count}", String(count));
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - total);
  type Suggestion = {
    _id: string;
    name: string;
    price: number;
    image: string;
    slug?: string;
    sizes: string[];
  };
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  useEffect(() => {
    if (!open || remainingForFreeDelivery <= 0) return;
    const exclude = new Set(items.map((i) => i.productId));
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products?limit=24&sort=newest");
        if (!res.ok) return;
        const data = (await res.json()) as {
          products?: Array<{
            _id: string;
            name: string;
            price: number;
            coverImage?: string;
            images?: string[];
            slug?: string;
            sizes?: string[];
          }>;
        };
        const products = Array.isArray(data.products) ? data.products : [];
        const candidates = products
          .filter((p) => p && !exclude.has(p._id) && typeof p.price === "number" && p.price > 0)
          .map((p) => ({
            _id: String(p._id),
            name: String(p.name || ""),
            price: Number(p.price || 0),
            image: String(p.coverImage || p.images?.[0] || ""),
            slug: p.slug,
            sizes: Array.isArray(p.sizes) ? p.sizes : [],
          }))
          .map((p) => ({ p, diff: p.price - remainingForFreeDelivery }))
          .filter(
            (x) =>
              x.p.price <= Math.max(remainingForFreeDelivery * 2, remainingForFreeDelivery + 500)
          )
          .sort((a, b) => {
            const sa = a.diff >= 0 ? a.diff : Math.abs(a.diff) + 100000;
            const sb = b.diff >= 0 ? b.diff : Math.abs(b.diff) + 100000;
            return sa - sb || a.p.price - b.p.price;
          });
        if (!cancelled) setSuggestion(candidates[0]?.p ?? null);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [open, remainingForFreeDelivery, items]);

  const visibleSuggestion = open && remainingForFreeDelivery > 0 ? suggestion : null;

  const renderBody = (titleId: string) => (
    <>
      <div className="flex items-center justify-between border-b border-border px-5 py-5">
        <h2 id={titleId} className="text-[11px] text-charcoal">
          {title}
        </h2>
        <button
          onClick={onClose}
          aria-label={t("cart.closeBag")}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-charcoal/5 hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
        {items.length > 0 && (
          <div className="mb-6">
            <FreeDeliveryProgress
              subtotal={total}
              threshold={FREE_DELIVERY_THRESHOLD}
              labels={{
                remaining: (amount) =>
                  t("cart.freeDeliveryRemaining").replace("{amount}", String(amount)),
                unlocked: t("cart.freeDeliveryUnlocked"),
              }}
            />
            {visibleSuggestion && (
              <div className="mt-4 border border-border bg-white/50 p-3">
                <p className="text-[10px] text-muted-foreground">
                  {t("cart.freeDeliveryRemaining").replace(
                    "{amount}",
                    String(remainingForFreeDelivery)
                  )}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden bg-[#ece7df]">
                    {visibleSuggestion.image ? (
                      <Image
                        src={visibleSuggestion.image}
                        alt={visibleSuggestion.name}
                        fill
                        className="object-cover"
                        sizes="44px"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-charcoal">{visibleSuggestion.name}</p>
                    <p className="text-xs text-muted-foreground">{visibleSuggestion.price} DH</p>
                  </div>
                  {visibleSuggestion.sizes && visibleSuggestion.sizes.length > 0 ? (
                    <Link
                      href={`/shop/${visibleSuggestion.slug || visibleSuggestion._id}`}
                      onClick={onClose}
                      className="inline-flex min-h-11 items-center border border-charcoal px-3 text-[10px] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    >
                      {t("cart.view")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        ensureItem({
                          productId: visibleSuggestion._id,
                          name: visibleSuggestion.name,
                          price: visibleSuggestion.price,
                          size: "One Size",
                          image: visibleSuggestion.image,
                        });
                      }}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center border border-charcoal px-3 text-[10px] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                      aria-label={t("product.addToBag")}
                    >
                      +
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {pending && (
          <div className="mb-4 flex items-center justify-between gap-4 border border-border bg-cream px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {t("cart.remove")} � {pending.item.name}
            </span>
            <button
              type="button"
              onClick={undoRemove}
              className="inline-flex min-h-11 items-center text-[11px] text-charcoal underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            >
              {t("cart.undo")}
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-heading text-3xl text-charcoal">{t("cart.empty")}</p>
            <Link
              href="/shop"
              onClick={onClose}
              className="mt-6 inline-flex min-h-[52px] items-center justify-center border border-charcoal px-6 text-[11px] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            >
              {t("cart.browseCollection")}
            </Link>
            <div className="mt-6 flex justify-center gap-4 text-[11px] text-muted-foreground">
              <Link
                href="/shop?category=tuxedo"
                onClick={onClose}
                className="inline-flex min-h-11 items-center hover:text-charcoal"
              >
                Tuxedo
              </Link>
              <Link
                href="/shop?category=moccasin"
                onClick={onClose}
                className="inline-flex min-h-11 items-center hover:text-charcoal"
              >
                Moccasin
              </Link>
              <Link
                href="/shop?category=accessories"
                onClick={onClose}
                className="inline-flex min-h-11 items-center hover:text-charcoal"
              >
                Accessories
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <m.div
                  key={`${item.productId}-${item.size}`}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{
                    duration: 0.25,
                    ease: EASE,
                    delay: reduce ? 0 : Math.min(index * 0.05, 0.2),
                  }}
                  className="flex gap-4 border-b border-border/70 pb-5"
                >
                  <div className="relative h-[100px] w-[80px] shrink-0 overflow-hidden bg-[#ece7df]">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center font-heading text-2xl text-muted-foreground/40">
                        M
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-medium text-charcoal">{item.name}</h3>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {t("cart.size")}: {item.size}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm text-charcoal">{item.price} DH</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-border">
                        <button
                          type="button"
                          aria-label={t("cart.decreaseQty").replace("{name}", item.name)}
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity - 1)
                          }
                          className="inline-flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-charcoal/[0.04] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-sm text-charcoal" aria-live="polite">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={t("cart.increaseQty").replace("{name}", item.name)}
                          onClick={() =>
                            updateQuantity(item.productId, item.size, item.quantity + 1)
                          }
                          className="inline-flex h-11 w-11 items-center justify-center text-charcoal transition-colors hover:bg-charcoal/[0.04] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => scheduleRemove(item, index)}
                        className="min-h-11 px-1 text-[11px] text-muted-foreground underline decoration-transparent underline-offset-4 transition-colors hover:text-charcoal hover:decoration-border focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                      >
                        {t("cart.remove")}
                      </button>
                    </div>
                  </div>
                </m.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="border-t border-border px-5 py-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{t("cart.subtotal")}</span>
            <span className="font-medium text-charcoal">{total} DH</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {t("cart.deliveryFreeOver").replace("{threshold}", String(FREE_DELIVERY_THRESHOLD))}
          </p>
          {WHATSAPP_CONFIRM_BEFORE_SHIP && (
            <p className="mt-1 text-xs text-muted-foreground">
              {t("checkout.confirmBeforeShipping")}
            </p>
          )}
          <Button href="/checkout" onClick={onClose} variant="commit" block className="mt-5">
            {t("cart.checkoutWithTotal").replace("{total}", String(total))}
          </Button>
          <button
            type="button"
            onClick={onClose}
            className="mt-3 flex min-h-11 w-full items-center justify-center text-[11px] text-muted-foreground transition-colors hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            {t("cart.continueShopping")}
          </button>
        </div>
      )}
    </>
  );

  if (typeof document === "undefined") return null;

  return createPortal(
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {open && (
            <>
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 z-50 bg-charcoal/50"
                onClick={onClose}
              />

              {/* Desktop drawer */}
              <m.div
                ref={desktopPanelRef}
                data-cart-panel="true"
                {...dialogProps}
                aria-labelledby="cart-title-desktop"
                initial={reduce ? { opacity: 0 } : { x: "100%" }}
                animate={reduce ? { opacity: 1 } : { x: 0 }}
                exit={reduce ? { opacity: 0 } : { x: "100%" }}
                transition={reduce ? { duration: 0.15 } : drawerSpring}
                className="fixed inset-y-0 end-0 z-50 hidden w-full max-w-[460px] flex-col bg-[#faf7f2] shadow-2xl md:flex"
              >
                {renderBody("cart-title-desktop")}
              </m.div>

              {/* Mobile bottom sheet */}
              <m.div
                ref={mobilePanelRef}
                data-cart-panel="true"
                {...dialogProps}
                aria-labelledby="cart-title-mobile"
                initial={reduce ? { opacity: 0 } : { y: "100%" }}
                animate={reduce ? { opacity: 1 } : { y: 0 }}
                exit={reduce ? { opacity: 0 } : { y: "100%" }}
                transition={reduce ? { duration: 0.15 } : drawerSpring}
                drag={reduce ? false : "y"}
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.5 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 120 || info.velocity.y > 500) onClose();
                }}
                className="fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col rounded-t-3xl bg-[#faf7f2] shadow-2xl md:hidden"
              >
                <div
                  className="flex justify-center pb-1 pt-3 touch-none"
                  onPointerDown={(e) => dragControls.start(e)}
                >
                  <span className="h-1 w-10 rounded-full bg-charcoal/15" aria-hidden="true" />
                </div>
                {renderBody("cart-title-mobile")}
              </m.div>
            </>
          )}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>,
    document.body
  );
}
