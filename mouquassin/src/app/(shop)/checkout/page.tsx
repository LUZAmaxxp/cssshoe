"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, ChevronDown, Loader2, MapPin, Navigation } from "lucide-react";
import { useCartStore } from "@/stores/cart";
import { useLocale } from "@/i18n/context";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validations/checkout";
import {
  FREE_DELIVERY_THRESHOLD,
  PAY_ON_DELIVERY,
  RETURN_DAYS,
  SHOW_DELIVERY_WINDOW,
  SHOW_FREE_DELIVERY_CLAIM,
  WHATSAPP_CONFIRM_BEFORE_SHIP,
} from "@/lib/store-config";
import { FreeDeliveryProgress } from "@/components/motion/FreeDeliveryProgress";
import type { LatLng } from "@/components/shop/DeliveryMap";

const DeliveryMap = dynamic(
  () => import("@/components/shop/DeliveryMap").then((m) => m.DeliveryMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[180px] md:h-64 border border-border bg-muted animate-pulse" />
    ),
  }
);

type Step = 1 | 2;
const STEPS: Step[] = [1, 2];

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const clearCart = useCartStore((s) => s.clearCart);
  const { t } = useLocale();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [deliveryPos, setDeliveryPos] = useState<LatLng>({ lat: 33.5731, lng: -7.5898 });

  const {
    register,
    handleSubmit,
    trigger,
    control,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { name: "", email: "", phone: "", address: "" },
    mode: "onBlur",
  });

  const values = useWatch({ control }) as CheckoutFormValues;
  const checkoutTracked = useRef(false);
  const itemQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    trackMetaEvent("InitiateCheckout", {
      content_ids: items.map((item) => item.productId),
      num_items: itemQuantity,
      value: totalPrice(),
      currency: "MAD",
    });
  }, [items, itemQuantity, totalPrice]);

  const total = totalPrice();
  const fmt = (n: number) => `${n} DH`;
  const reassuranceLines = [
    SHOW_FREE_DELIVERY_CLAIM
      ? t("product.freeDeliveryOver").replace("{threshold}", String(FREE_DELIVERY_THRESHOLD))
      : null,
    SHOW_DELIVERY_WINDOW ? t("product.deliveredIn") : null,
    WHATSAPP_CONFIRM_BEFORE_SHIP ? t("checkout.confirmBeforeShipping") : null,
    PAY_ON_DELIVERY ? t("product.payOnDelivery") : null,
    RETURN_DAYS > 0 ? t("product.returnsDays").replace("{days}", String(RETURN_DAYS)) : null,
  ].filter(Boolean) as string[];

  const stepLabel = (s: Step) =>
    s === 1 ? t("checkout.information") : t("checkout.reviewConfirm");

  const goNext = async () => {
    const ok = await trigger(["name", "phone", "email", "address"]);
    if (!ok) return;
    setStep(2);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setDeliveryPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const onSubmit = async (formValues: CheckoutFormValues) => {
    if (items.length === 0) return;
    if (step !== 2) {
      await goNext();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const orderData = {
        customerName: formValues.name,
        email: formValues.email,
        phone: formValues.phone,
        deliveryLocation: {
          lat: deliveryPos.lat,
          lng: deliveryPos.lng,
          address: formValues.address,
        },
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          qty: item.quantity,
          size: item.size,
        })),
        totalPrice: total,
      };
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.code === "OUT_OF_STOCK") {
          setError(t("checkout.outOfStock"));
          return;
        }
        if (data?.code === "SIZE_REQUIRED") {
          setError(typeof data.error === "string" ? data.error : t("checkout.error"));
          return;
        }
        if (typeof data?.error === "string" && res.status === 400) {
          setError(data.error);
          return;
        }
        throw new Error("Failed to create order");
      }
      const order = await res.json();
      clearCart();
      setRedirecting(true);
      router.replace(`/order/${order._id}`);
    } catch {
      setError(t("checkout.error"));
    } finally {
      setLoading(false);
    }
  };

  const fieldError = (name: keyof CheckoutFormValues) =>
    errors[name] ? (
      <p className="mt-1 text-xs text-red-600" role="alert">
        {t(errors[name]!.message ?? "checkout.error")}
      </p>
    ) : null;

  const inputClass = (name: keyof CheckoutFormValues) =>
    `h-12 w-full border bg-white px-3 text-base md:text-sm text-charcoal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-focus ${errors[name] ? "border-red-500" : "border-border"}`;

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212631604905";

  if (redirecting) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center px-4 pt-24 text-center">
        <Loader2 className="mb-4 h-8 w-8 animate-spin text-charcoal" />
        <p className="text-sm text-muted-foreground">{t("order.loading")}</p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 pt-24 text-center md:pt-28">
        <h1 className="font-heading text-3xl text-charcoal">{t("checkout.title")}</h1>
        <p className="mt-3 text-muted-foreground">{t("checkout.empty")}</p>
        <button
          onClick={() => router.push("/shop")}
          className="mt-6 inline-flex h-[52px] items-center justify-center bg-burgundy px-6 text-[11px] text-cream transition-colors hover:bg-charcoal"
        >
          {t("checkout.browseShop")}
        </button>
      </main>
    );
  }

  const summary = (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={`${item.productId}-${item.size}`} className="flex gap-3">
          <div className="relative h-[72px] w-[56px] shrink-0 overflow-hidden bg-[#ece7df]">
            {item.image ? (
              <Image src={item.image} alt={item.name} fill className="object-cover" sizes="56px" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center font-heading text-lg text-muted-foreground/40">
                M
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-charcoal">{item.name}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {t("checkout.size")}: {item.size} ��� {item.quantity}
            </p>
          </div>
          <p className="text-sm text-charcoal">{item.price * item.quantity} DH</p>
        </div>
      ))}
      <div className="border-t border-border pt-4 space-y-2">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{t("checkout.subtotal")}</span>
          <span>{fmt(total)}</span>
        </div>
        <div className="flex justify-between text-base font-medium text-charcoal">
          <span>{t("checkout.total")}</span>
          <span>{fmt(total)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <main className="bg-cream pb-28 md:pb-16">
      <div className="border-b border-border bg-cream">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 md:px-8">
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center gap-2 text-[11px] text-muted-foreground hover:text-charcoal"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span className="hidden sm:inline">{t("checkout.backToBag")}</span>
          </Link>
          <span className="font-heading text-lg text-charcoal">Lyzane</span>
          <a
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-muted-foreground hover:text-charcoal"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 pt-8 md:px-8 md:pt-12">
        <h1 className="font-heading text-3xl text-charcoal md:text-4xl">{t("checkout.title")}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t("checkout.confirmBeforeShipping")}</p>

        <div className="mt-8">
          <div className="flex items-center gap-3">
            {STEPS.map((s, idx) => {
              const done = step > s;
              const active = step === s;
              return (
                <div key={s} className="flex flex-1 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (s === 1) goBack();
                    }}
                    disabled={s === 2 && step === 1}
                    className="flex items-center gap-3 text-left disabled:cursor-default"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] transition-colors ${done ? "border-charcoal bg-charcoal text-cream" : active ? "border-charcoal text-charcoal" : "border-border text-muted-foreground"}`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : s}
                    </span>
                    <span
                      className={`text-[11px] ${active || done ? "text-charcoal" : "text-muted-foreground"}`}
                    >
                      {stepLabel(s)}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-px flex-1 ${step > s ? "bg-charcoal" : "bg-border"}`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground md:hidden">
            {t("checkout.stepOf").replace("{current}", String(step)).replace("{total}", "2")} —{" "}
            {stepLabel(step)}
          </p>
        </div>

        {/* Mobile summary */}
        <div className="mt-6 border border-border bg-[#faf7f2] md:hidden">
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            className="flex min-h-[52px] w-full items-center justify-between px-4 text-left"
          >
            <span className="text-[11px] text-charcoal">{t("checkout.orderSummary")}</span>
            <span className="flex items-center gap-2 text-sm text-charcoal">
              {fmt(total)}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${summaryOpen ? "rotate-180" : ""}`}
              />
            </span>
          </button>
          {summaryOpen && <div className="border-t border-border px-4 py-4">{summary}</div>}
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14"
        >
          <div className="space-y-6">
            {step === 1 ? (
              <>
                <section className="border border-charcoal bg-[#faf7f2] p-5 md:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-charcoal text-[11px] text-charcoal">
                      1
                    </span>
                    <p className="text-[11px] text-charcoal">{t("checkout.information")}</p>
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label
                        htmlFor="co-name"
                        className="mb-1.5 block text-sm font-medium text-charcoal"
                      >
                        {t("checkout.fullName")}
                      </label>
                      <input
                        id="co-name"
                        type="text"
                        autoComplete="name"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "err-name" : undefined}
                        className={inputClass("name")}
                        placeholder={t("checkout.fullNamePlaceholder")}
                        {...register("name")}
                      />
                      {errors.name && (
                        <p id="err-name" className="mt-1 text-xs text-red-600" role="alert">
                          {t(errors.name.message ?? "checkout.error")}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="co-phone"
                        className="mb-1.5 block text-sm font-medium text-charcoal"
                      >
                        {t("checkout.phone")}
                      </label>
                      <input
                        id="co-phone"
                        type="tel"
                        autoComplete="tel"
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? "err-phone" : undefined}
                        className={inputClass("phone")}
                        placeholder={t("checkout.phonePlaceholder")}
                        {...register("phone")}
                      />
                      {errors.phone && (
                        <p id="err-phone" className="mt-1 text-xs text-red-600" role="alert">
                          {t(errors.phone.message ?? "checkout.error")}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="co-email"
                        className="mb-1.5 block text-sm font-medium text-charcoal"
                      >
                        {t("checkout.email")}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({t("checkout.optional")})
                        </span>
                      </label>
                      <input
                        id="co-email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={Boolean(errors.email)}
                        className={inputClass("email")}
                        placeholder={t("checkout.emailPlaceholder")}
                        {...register("email")}
                      />
                      {fieldError("email")}
                    </div>
                  </div>

                  <div className="mt-8 border-t border-border pt-6">
                    <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-charcoal">
                      <MapPin className="h-4 w-4" />
                      {t("checkout.mapTitle")}
                    </p>
                    <p className="mb-3 text-xs text-muted-foreground">{t("checkout.mapHint")}</p>
                    <div className="relative">
                      <DeliveryMap position={deliveryPos} onPick={setDeliveryPos} />
                      <button
                        type="button"
                        onClick={useMyLocation}
                        className="absolute bottom-3 start-3 z-[400] inline-flex min-h-11 items-center gap-2 border border-border bg-white/95 px-3 text-[11px] text-charcoal shadow-sm backdrop-blur-sm hover:bg-white"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {t("checkout.useMyLocation")}
                      </button>
                    </div>

                    <div className="mt-4">
                      <label
                        htmlFor="co-address"
                        className="mb-1.5 block text-sm font-medium text-charcoal"
                      >
                        {t("checkout.address")}
                      </label>
                      <textarea
                        id="co-address"
                        autoComplete="street-address"
                        aria-invalid={Boolean(errors.address)}
                        aria-describedby={errors.address ? "err-address" : undefined}
                        className={`min-h-[100px] w-full border bg-white px-3 py-3 text-base md:text-sm text-charcoal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-focus ${errors.address ? "border-red-500" : "border-border"}`}
                        placeholder={t("checkout.addressPlaceholder")}
                        {...register("address")}
                      />
                      {errors.address && (
                        <p id="err-address" className="mt-1 text-xs text-red-600" role="alert">
                          {t(errors.address.message ?? "checkout.error")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => void goNext()}
                      className="inline-flex h-[52px] w-full items-center justify-center bg-charcoal px-6 text-[11px] text-cream transition-colors hover:bg-brass-dark sm:w-auto"
                    >
                      {t("checkout.continueToReview")}
                    </button>
                    <p className="text-xs text-muted-foreground">{t("checkout.noPayment")}</p>
                  </div>
                </section>
              </>
            ) : (
              <section className="border border-charcoal bg-[#faf7f2] p-5 md:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-charcoal text-[11px] text-charcoal">
                      2
                    </span>
                    <p className="text-[11px] text-charcoal">{t("checkout.reviewConfirm")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={goBack}
                    className="text-[11px] text-muted-foreground underline underline-offset-4 hover:text-charcoal"
                  >
                    {t("checkout.edit")}
                  </button>
                </div>

                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div className="border border-border bg-white/60 p-4">
                    <p className="text-[11px] text-muted-foreground">{t("checkout.contact")}</p>
                    <div className="mt-3 space-y-1.5 text-sm text-charcoal">
                      <p>{values.name}</p>
                      <p dir="ltr">{values.phone}</p>
                      {values.email && <p>{values.email}</p>}
                    </div>
                  </div>
                  <div className="border border-border bg-white/60 p-4">
                    <p className="text-[11px] text-muted-foreground">
                      {t("checkout.deliveryStep")}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-charcoal">{values.address}</p>
                  </div>
                </div>

                <div className="mt-6 border-t border-border pt-6">
                  <p className="text-[11px] text-muted-foreground">{t("checkout.orderSummary")}</p>
                  <div className="mt-4 md:hidden">{summary}</div>
                  <div className="mt-5">
                    <FreeDeliveryProgress
                      subtotal={total}
                      threshold={FREE_DELIVERY_THRESHOLD}
                      labels={{
                        remaining: (amount) =>
                          t("cart.freeDeliveryRemaining").replace("{amount}", String(amount)),
                        unlocked: t("cart.freeDeliveryUnlocked"),
                      }}
                    />
                  </div>
                </div>

                {error && (
                  <p className="mt-5 text-sm text-danger" role="alert">
                    {error}
                  </p>
                )}

                <ul className="mt-6 space-y-1.5 text-xs text-muted-foreground">
                  {reassuranceLines.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span
                        className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass"
                        aria-hidden="true"
                      />
                      {line}
                    </li>
                  ))}
                  <li className="flex items-start gap-2">
                    <span
                      className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass"
                      aria-hidden="true"
                    />
                    {t("checkout.noPayment")}
                  </li>
                </ul>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex h-[52px] items-center justify-center border border-charcoal px-6 text-[11px] text-charcoal transition-colors hover:bg-charcoal hover:text-cream sm:w-auto"
                  >
                    {t("checkout.edit")}
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="hidden h-[52px] flex-1 items-center justify-center bg-burgundy px-6 text-[11px] text-cream transition-colors hover:bg-charcoal disabled:opacity-50 md:inline-flex"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}
                      </>
                    ) : (
                      t("checkout.placeOrderTotal").replace("{total}", fmt(total))
                    )}
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Desktop summary */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 border border-border bg-[#faf7f2] p-6">
              <h2 className="text-[11px] text-charcoal">{t("checkout.orderSummary")}</h2>
              <div className="mt-6">{summary}</div>
              <div className="mt-6">
                <FreeDeliveryProgress
                  subtotal={total}
                  threshold={FREE_DELIVERY_THRESHOLD}
                  labels={{
                    remaining: (amount) =>
                      t("cart.freeDeliveryRemaining").replace("{amount}", String(amount)),
                    unlocked: t("cart.freeDeliveryUnlocked"),
                  }}
                />
              </div>
              <div className="mt-6">
                {step === 1 ? (
                  <button
                    type="button"
                    onClick={() => void goNext()}
                    className="inline-flex h-[52px] w-full items-center justify-center bg-charcoal px-6 text-[11px] text-cream transition-colors hover:bg-brass-dark"
                  >
                    {t("checkout.continueToReview")}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-[52px] w-full items-center justify-center bg-burgundy px-6 text-[11px] text-cream transition-colors hover:bg-charcoal disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}
                      </>
                    ) : (
                      t("checkout.placeOrderTotal").replace("{total}", fmt(total))
                    )}
                  </button>
                )}
              </div>
              <ul className="mt-4 space-y-1.5 text-xs leading-5 text-muted-foreground">
                {reassuranceLines.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span
                      className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass"
                      aria-hidden="true"
                    />
                    {line}
                  </li>
                ))}
                <li className="flex items-start gap-2">
                  <span
                    className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass"
                    aria-hidden="true"
                  />
                  {t("checkout.noPayment")}
                </li>
              </ul>
              {error && (
                <p className="mt-3 text-sm text-danger" role="alert">
                  {error}
                </p>
              )}
            </div>
          </aside>

          {/* Mobile sticky bar */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-cream/[0.96] px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-sm md:hidden">
            <div className="mx-auto flex max-w-[1200px] items-center gap-4">
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{t("checkout.total")}</p>
                <p className="text-sm font-medium text-charcoal">{fmt(total)}</p>
              </div>
              {step === 1 ? (
                <button
                  type="button"
                  onClick={() => void goNext()}
                  className="inline-flex h-[52px] flex-1 items-center justify-center bg-charcoal px-6 text-[11px] text-cream transition-colors hover:bg-brass-dark"
                >
                  {t("checkout.continueToReview")}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-[52px] flex-1 items-center justify-center bg-burgundy px-6 text-[11px] text-cream transition-colors hover:bg-charcoal disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}
                    </>
                  ) : (
                    t("checkout.placeOrderTotal").replace("{total}", fmt(total))
                  )}
                </button>
              )}
            </div>
            {error && step === 2 && (
              <p className="mt-2 text-xs text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
