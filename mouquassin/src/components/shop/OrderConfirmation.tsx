"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "motion/react";
import { DrawCheck } from "@/components/motion/DrawCheck";
import { EASE, durations, STAGGER } from "@/lib/motion";
import { useLocale } from "@/i18n/context";
import { statusConfig, type OrderStatus } from "@/lib/types";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

interface OrderItem {
  productId?: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
  image?: string;
}

interface Props {
  order: {
    _id: string;
    status: OrderStatus;
    customerName: string;
    phone?: string;
    deliveryAddress: string;
    items: OrderItem[];
    totalPrice: number;
    createdAt: string;
  };
  locale: string;
}

export function OrderConfirmation({ order, locale }: Props) {
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const shortId = order._id.slice(-6).toUpperCase();
  const firstName = order.customerName.trim().split(/\s+/)[0] || order.customerName;
  const steps = [t("order.nextStep1"), t("order.nextStep2"), t("order.nextStep3")];
  const whatsappUrl = buildWhatsAppOrderUrl({
    orderId: order._id,
    customerName: order.customerName,
    phone: order.phone,
    deliveryAddress: order.deliveryAddress,
    items: order.items,
    totalPrice: order.totalPrice,
  });

  useEffect(() => {
    const key = `lyzane_whatsapp_confirm_${order._id}`;
    try {
      if (window.sessionStorage.getItem(key) === "1") return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // If storage is unavailable, still try once.
    }
    const timer = window.setTimeout(() => {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [order._id, whatsappUrl]);

  const block = (delay: number, className: string, children: React.ReactNode) => (
    <m.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduce ? { duration: 0 } : { duration: durations.reveal * 0.7, ease: EASE, delay }
      }
    >
      {children}
    </m.div>
  );

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <main className="bg-cream pb-20">
          <div className="mx-auto max-w-3xl px-4 pt-28 md:pt-32">
            <div className="text-center">
              <div className="mx-auto flex justify-center">
                <DrawCheck className="h-[72px] w-[72px]" />
              </div>
              {block(
                0.3,
                "mt-8",
                <p className="text-[11px] text-brass-ink">
                  {t("order.received").replace("{id}", shortId)}
                </p>
              )}
              {block(
                0.4,
                "mt-4",
                <h1 className="font-heading text-4xl leading-[1.1] text-charcoal md:text-5xl">
                  {t("order.thankYouName").replace("{name}", firstName)}
                </h1>
              )}
              {block(
                0.5,
                "mt-4",
                <p className="mx-auto max-w-md text-sm leading-7 text-muted-foreground">
                  {t("checkout.confirmBeforeShipping")}
                </p>
              )}
            </div>

            {block(
              0.6,
              "mt-12 border border-border bg-[#faf7f2]",
              <div className="p-6 md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                  <div>
                    <p className="text-[11px] text-muted-foreground">{t("order.title")}</p>
                    <p className="mt-2 text-sm text-charcoal">#{shortId}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString(locale, {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${statusConfig[order.status].color}`}
                  >
                    {t(`order.status.${order.status}`)}
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  {order.items.map((item, i) => (
                    <div
                      key={`${item.productId || item.name}-${i}`}
                      className="flex items-center gap-4"
                    >
                      <div className="relative h-[72px] w-[56px] shrink-0 overflow-hidden bg-[#ece7df]">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="56px"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center font-heading text-lg text-muted-foreground/40">
                            M
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-charcoal">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.size ? (
                            <>
                              {t("order.size")}: {item.size} �{" "}
                            </>
                          ) : null}
                          {t("order.qty")}: {item.qty}
                        </p>
                      </div>
                      <p className="text-sm text-charcoal">{item.price * item.qty} DH</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 space-y-2 border-t border-border pt-5">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>{t("cart.subtotal")}</span>
                    <span>{order.totalPrice} DH</span>
                  </div>
                  <div className="flex justify-between text-base font-medium text-charcoal">
                    <span>{t("order.total")}</span>
                    <span>{order.totalPrice} DH</span>
                  </div>
                </div>

                <div className="mt-6 border-t border-border pt-5">
                  <p className="text-[11px] text-muted-foreground">{t("order.deliveryTo")}</p>
                  <p className="mt-2 text-sm leading-6 text-charcoal">{order.deliveryAddress}</p>
                </div>
              </div>
            )}

            {block(
              0.75,
              "mt-10",
              <div>
                <h2 className="text-[11px] text-charcoal">{t("order.whatHappensNext")}</h2>
                <ol className="mt-5 space-y-4">
                  {steps.map((step, i) => (
                    <m.li
                      key={i}
                      className="flex gap-4 text-sm text-muted-foreground"
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { duration: 0.5, ease: EASE, delay: 0.85 + i * STAGGER }
                      }
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-[11px] text-charcoal">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 leading-6">{step}</span>
                    </m.li>
                  ))}
                </ol>
              </div>
            )}

            {block(
              0.95,
              "mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center",
              <>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-[52px] items-center justify-center bg-burgundy px-6 text-[11px] text-cream transition-colors hover:bg-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                >
                  {t("order.confirmOnWhatsApp")}
                </a>
                <Link
                  href="/shop"
                  className="inline-flex h-[52px] items-center justify-center border border-charcoal px-6 text-[11px] text-charcoal transition-colors hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                >
                  {t("order.continueShopping")}
                </Link>
                <p className="text-xs text-muted-foreground">{t("checkout.noPayment")}</p>
              </>
            )}
          </div>
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}
