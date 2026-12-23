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
import { FREE_DELIVERY_THRESHOLD, PAY_ON_DELIVERY, RETURN_DAYS, SHOW_DELIVERY_WINDOW, SHOW_FREE_DELIVERY_CLAIM, WHATSAPP_CONFIRM_BEFORE_SHIP } from "@/lib/store-config";
import { FreeDeliveryProgress } from "@/components/motion/FreeDeliveryProgress";
import type { LatLng } from "@/components/shop/DeliveryMap";

const DeliveryMap = dynamic(
  () => import("@/components/shop/DeliveryMap").then((m) => m.DeliveryMap),
  {
    ssr: false,
    loading: () => <div className="h-[170px] md:h-64 border border-border bg-muted animate-pulse" />,
  }
);

type Step = 1 | 2 | 3;
const STEPS: Step[] = [1, 2, 3];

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
  const [completed, setCompleted] = useState<Record<number, boolean>>({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [deliveryPos, setDeliveryPos] = useState<LatLng>({ lat: 33.5731, lng: -7.5898 });

  const { register, handleSubmit, trigger, control, formState: { errors } } = useForm<CheckoutFormValues>({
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
    SHOW_FREE_DELIVERY_CLAIM ? t("product.freeDeliveryOver").replace("{threshold}", String(FREE_DELIVERY_THRESHOLD)) : null,
    SHOW_DELIVERY_WINDOW ? t("product.deliveredIn") : null,
    WHATSAPP_CONFIRM_BEFORE_SHIP ? t("checkout.confirmBeforeShipping") : null,
    PAY_ON_DELIVERY ? t("product.payOnDelivery") : null,
    RETURN_DAYS > 0 ? t("product.returnsDays").replace("{days}", String(RETURN_DAYS)) : null,
  ].filter(Boolean) as string[];

  const stepLabel = (s: Step) => s === 1 ? t("checkout.contact") : s === 2 ? t("checkout.deliveryStep") : t("checkout.review");
  const canGoNext = async (current: Step) => {
    if (current === 1) return trigger(["name", "phone", "email"]);
    if (current === 2) return trigger(["address"]);
    return true;
  };

  const goNext = async () => {
    const ok = await canGoNext(step);
    if (!ok) return;
    setCompleted((p) => ({ ...p, [step]: true }));
    const next = (step + 1) as Step;
    setStep(next);
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-step="${next}"] input, [data-step="${next}"] textarea, [data-step="${next}"] button`);
      el?.focus();
    }, 50);
  };

  const useMyLocation = () => {
    setLocationMsg("");
    if (!navigator.geolocation) {
      setLocationMsg(t("checkout.locationDenied"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setDeliveryPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocationMsg(t("checkout.locationDenied")),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const onSubmit = async (formValues: CheckoutFormValues) => {
    if (items.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const orderData = {
        customerName: formValues.name,
        email: formValues.email,
        phone: formValues.phone,
        deliveryLocation: { lat: deliveryPos.lat, lng: deliveryPos.lng, address: formValues.address },
        items: items.map((item) => ({ productId: item.productId, name: item.name, price: item.price, qty: item.quantity, size: item.size })),
        totalPrice: total,
      };
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(orderData) });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.code === "OUT_OF_STOCK") { setError(t("checkout.outOfStock")); return; }
        if (data?.code === "SIZE_REQUIRED") { setError(typeof data.error === "string" ? data.error : t("checkout.error")); return; }
        if (typeof data?.error === "string" && res.status === 400) { setError(data.error); return; }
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

  const fieldError = (name: keyof CheckoutFormValues) => errors[name] ? (
    <p className="mt-1 text-xs text-red-600" role="alert">{t(errors[name]!.message ?? "checkout.error")}</p>
  ) : null;

  const inputClass = (name: keyof CheckoutFormValues) =>
    `h-12 w-full border bg-white px-3 text-sm text-charcoal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-brass ${errors[name] ? "border-red-500" : "border-border"}`;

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
        <button onClick={() => router.push("/shop")} className="mt-6 inline-flex h-[52px] items-center justify-center bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal">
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
            {item.image ? <Image src={item.image} alt={item.name} fill className="object-cover" sizes="56px" /> : <div className="absolute inset-0 flex items-center justify-center font-heading text-lg text-muted-foreground/40">M</div>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-charcoal">{item.name}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{t("checkout.size")}: {item.size} � {item.quantity}</p>
          </div>
          <p className="text-sm text-charcoal">{item.price * item.quantity} DH</p>
        </div>
      ))}
      <div className="border-t border-border pt-4 space-y-2">
        <div className="flex justify-between text-sm text-muted-foreground"><span>{t("checkout.subtotal")}</span><span>{fmt(total)}</span></div>
        <div className="flex justify-between text-base font-medium text-charcoal"><span>{t("checkout.total")}</span><span>{fmt(total)}</span></div>
      </div>
    </div>
  );

  const stepHeader = (n: Step, title: string) => {
    const done = !!completed[n] && step !== n;
    const active = step === n;
    return (
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] ${done ? "border-charcoal bg-charcoal text-cream" : active ? "border-charcoal text-charcoal" : "border-border text-muted-foreground"}`}>
            {done ? <Check className="h-3.5 w-3.5" /> : n}
          </span>
          <p className={`text-[11px] uppercase tracking-[0.16em] ${active || done ? "text-charcoal" : "text-muted-foreground"}`}>{title}</p>
        </div>
        {done && <button type="button" onClick={() => setStep(n)} className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground underline underline-offset-4 hover:text-charcoal">{t("checkout.edit")}</button>}
      </div>
    );
  };

  return (
    <main className="bg-cream pb-28 md:pb-16">
      <div className="border-b border-border bg-cream">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 md:px-8">
          <Link href="/shop" className="inline-flex min-h-11 items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-charcoal">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span className="hidden sm:inline">{t("checkout.backToBag")}</span>
          </Link>
          <span className="font-heading text-lg tracking-[0.08em] text-charcoal">Lyzane</span>
          <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground hover:text-charcoal">WhatsApp</a>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 pt-8 md:px-8 md:pt-12">
        <h1 className="font-heading text-3xl text-charcoal md:text-4xl">{t("checkout.title")}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t("checkout.confirmBeforeShipping")}</p>

        {/* Mobile progress */}
        <div className="mt-6 md:hidden">
          <div className="flex gap-2">
            {STEPS.map((s) => (
              <div key={s} className={`h-[3px] flex-1 ${s <= step ? "bg-charcoal" : "bg-border"}`} />
            ))}
          </div>
          <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{t("checkout.stepOf").replace("{current}", String(step)).replace("{total}", "3")} � {stepLabel(step)}</p>
        </div>

        {/* Mobile summary */}
        <div className="mt-6 border border-border bg-[#faf7f2] md:hidden">
          <button type="button" onClick={() => setSummaryOpen((v) => !v)} className="flex min-h-[52px] w-full items-center justify-between px-4 text-left">
            <span className="text-[11px] uppercase tracking-[0.14em] text-charcoal">{t("checkout.orderSummary")}</span>
            <span className="flex items-center gap-2 text-sm text-charcoal">
              {fmt(total)}
              <ChevronDown className={`h-4 w-4 transition-transform ${summaryOpen ? "rotate-180" : ""}`} />
            </span>
          </button>
          {summaryOpen && <div className="border-t border-border px-4 py-4">{summary}</div>}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          <div className="space-y-4">
            {/* Step 1 */}
            <section data-step="1" className={`border p-5 md:p-6 ${step === 1 ? "border-charcoal bg-[#faf7f2]" : "border-border bg-transparent"}`}>
              {stepHeader(1, t("checkout.contact"))}
              {step === 1 ? (
                <div className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="co-name" className="mb-1.5 block text-sm font-medium text-charcoal">{t("checkout.fullName")}</label>
                    <input id="co-name" type="text" autoComplete="name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "err-name" : undefined} className={inputClass("name")} placeholder={t("checkout.fullNamePlaceholder")} {...register("name")} />
                    {errors.name && <p id="err-name" className="mt-1 text-xs text-red-600" role="alert">{t(errors.name.message ?? "checkout.error")}</p>}
                  </div>
                  <div>
                    <label htmlFor="co-phone" className="mb-1.5 block text-sm font-medium text-charcoal">{t("checkout.phone")}</label>
                    <input id="co-phone" type="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "err-phone" : undefined} className={inputClass("phone")} placeholder={t("checkout.phonePlaceholder")} {...register("phone")} />
                    {errors.phone && <p id="err-phone" className="mt-1 text-xs text-red-600" role="alert">{t(errors.phone.message ?? "checkout.error")}</p>}
                  </div>
                  <div>
                    <label htmlFor="co-email" className="mb-1.5 block text-sm font-medium text-charcoal">{t("checkout.email")} <span className="text-xs text-muted-foreground">({t("checkout.optional")})</span></label>
                    <input id="co-email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} className={inputClass("email")} placeholder={t("checkout.emailPlaceholder")} {...register("email")} />
                    {fieldError("email")}
                  </div>
                  <div className="pt-2">
                    <button type="button" onClick={() => void goNext()} className="inline-flex h-[52px] w-full items-center justify-center bg-charcoal px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-brass-dark md:w-auto">{t("checkout.continue")}</button>
                  </div>
                </div>
              ) : completed[1] ? (
                <p className="mt-4 text-sm text-muted-foreground">{values.name} � {values.phone}{values.email ? ` � ${values.email}` : ""}</p>
              ) : null}
            </section>

            {/* Step 2 */}
            <section data-step="2" className={`border p-5 md:p-6 ${step === 2 ? "border-charcoal bg-[#faf7f2]" : "border-border bg-transparent"}`}>
              {stepHeader(2, t("checkout.deliveryStep"))}
              {step === 2 ? (
                <div className="mt-6 space-y-4">
                  <div>
                    <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-charcoal"><MapPin className="h-4 w-4" />{t("checkout.mapTitle")}</p>
                    <p className="mb-3 text-xs text-muted-foreground">{t("checkout.mapHint")}</p>
                    <div className="relative">
                      <DeliveryMap position={deliveryPos} onPick={setDeliveryPos} />
                      <button type="button" onClick={useMyLocation} className="absolute bottom-3 start-3 z-[400] inline-flex min-h-11 items-center gap-2 border border-border bg-white/95 px-3 text-[11px] uppercase tracking-[0.12em] text-charcoal shadow-sm backdrop-blur-sm hover:bg-white">
                        <Navigation className="h-3.5 w-3.5" />{t("checkout.useMyLocation")}
                      </button>
                    </div>
                    {locationMsg && <p className="mt-2 text-xs text-muted-foreground" role="status">{locationMsg}</p>}
                  </div>
                  <div>
                    <label htmlFor="co-address" className="mb-1.5 block text-sm font-medium text-charcoal">{t("checkout.address")}</label>
                    <textarea id="co-address" autoComplete="street-address" aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "err-address" : undefined} className={`min-h-[100px] w-full border bg-white px-3 py-3 text-sm text-charcoal placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-brass ${errors.address ? "border-red-500" : "border-border"}`} placeholder={t("checkout.addressPlaceholder")} {...register("address")} />
                    {errors.address && <p id="err-address" className="mt-1 text-xs text-red-600" role="alert">{t(errors.address.message ?? "checkout.error")}</p>}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => void goNext()} className="inline-flex h-[52px] w-full items-center justify-center bg-charcoal px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-brass-dark md:w-auto">{t("checkout.continueToReview")}</button>
                  </div>
                </div>
              ) : completed[2] ? (
                <p className="mt-4 text-sm text-muted-foreground">{values.address}</p>
              ) : null}
            </section>

            {/* Step 3 */}
            <section data-step="3" className={`border p-5 md:p-6 ${step === 3 ? "border-charcoal bg-[#faf7f2]" : "border-border bg-transparent"}`}>
              {stepHeader(3, t("checkout.review"))}
              {step === 3 && (
                <div className="mt-6 space-y-5">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p><span className="text-charcoal">{t("checkout.fullName")}:</span> {values.name}</p>
                    <p><span className="text-charcoal">{t("checkout.phone")}:</span> <span dir="ltr">{values.phone}</span></p>
                    {values.email && <p><span className="text-charcoal">{t("checkout.email")}:</span> {values.email}</p>}
                    <p><span className="text-charcoal">{t("checkout.address")}:</span> {values.address}</p>
                  </div>
                  <div className="md:hidden">
                    <FreeDeliveryProgress subtotal={total} threshold={FREE_DELIVERY_THRESHOLD} labels={{ remaining: (amount) => t("cart.freeDeliveryRemaining").replace("{amount}", String(amount)), unlocked: t("cart.freeDeliveryUnlocked") }} />
                  </div>
                  {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
                  <ul className="space-y-1.5 text-xs text-muted-foreground">
                    {reassuranceLines.map((line) => <li key={line} className="flex items-start gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass" aria-hidden="true" />{line}</li>)}
                    <li className="flex items-start gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass" aria-hidden="true" />{t("checkout.noPayment")}</li>
                  </ul>
                  <button type="submit" disabled={loading} className="hidden h-[52px] w-full items-center justify-center bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal disabled:opacity-50 md:inline-flex">
                    {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}</> : t("checkout.placeOrderTotal").replace("{total}", fmt(total))}
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Desktop summary */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 border border-border bg-[#faf7f2] p-6">
              <h2 className="text-[11px] uppercase tracking-[0.18em] text-charcoal">{t("checkout.orderSummary")}</h2>
              <div className="mt-6">{summary}</div>
              <div className="mt-6">
                <FreeDeliveryProgress subtotal={total} threshold={FREE_DELIVERY_THRESHOLD} labels={{ remaining: (amount) => t("cart.freeDeliveryRemaining").replace("{amount}", String(amount)), unlocked: t("cart.freeDeliveryUnlocked") }} />
              </div>
              <button type="submit" disabled={loading || step !== 3} className="mt-6 inline-flex h-[52px] w-full items-center justify-center bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal disabled:opacity-50">
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}</> : t("checkout.placeOrderTotal").replace("{total}", fmt(total))}
              </button>
              <ul className="mt-4 space-y-1.5 text-xs leading-5 text-muted-foreground">
                {reassuranceLines.map((line) => <li key={line} className="flex items-start gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass" aria-hidden="true" />{line}</li>)}
                <li className="flex items-start gap-2"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brass" aria-hidden="true" />{t("checkout.noPayment")}</li>
              </ul>
              {error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}
            </div>
          </aside>

          {/* Mobile sticky bar */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-cream/[0.96] px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-sm md:hidden">
            <div className="mx-auto flex max-w-[1200px] items-center gap-4">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{t("checkout.total")}</p>
                <p className="text-sm font-medium text-charcoal">{fmt(total)}</p>
              </div>
              {step < 3 ? (
                <button type="button" onClick={() => void goNext()} className="inline-flex h-[52px] flex-1 items-center justify-center bg-charcoal px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-brass-dark">
                  {step === 1 ? t("checkout.continue") : t("checkout.continueToReview")}
                </button>
              ) : (
                <button type="submit" disabled={loading} className="inline-flex h-[52px] flex-1 items-center justify-center bg-burgundy px-6 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors hover:bg-charcoal disabled:opacity-50">
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> {t("checkout.processing")}</> : t("checkout.placeOrderTotal").replace("{total}", fmt(total))}
                </button>
              )}
            </div>
            {error && step === 3 && <p className="mt-2 text-xs text-destructive" role="alert">{error}</p>}
          </div>
        </form>
      </div>
    </main>
  );
}
