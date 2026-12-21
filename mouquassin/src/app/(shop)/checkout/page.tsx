"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useCartStore } from "@/stores/cart";
import { useLocale } from "@/i18n/context";
import { trackMetaEvent } from "@/lib/meta-pixel";
import { checkoutSchema, type CheckoutFormValues } from "@/lib/validations/checkout";
import { MapPin, Phone, User, Mail, Loader2 } from "lucide-react";
import type { LatLng } from "@/components/shop/DeliveryMap";

// Leaflet touches window at import time — client-only, defined at module scope
// so position updates don't remount the map.
const DeliveryMap = dynamic(
  () => import("@/components/shop/DeliveryMap").then((m) => m.DeliveryMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-lg border border-border bg-muted animate-pulse" />
    ),
  }
);

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const totalPrice = useCartStore((s) => s.totalPrice);
  const clearCart = useCartStore((s) => s.clearCart);
  const { t } = useLocale();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);
  // Casablanca until the customer taps the map or drags the pin.
  const [deliveryPos, setDeliveryPos] = useState<LatLng>({
    lat: 33.5731,
    lng: -7.5898,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { name: "", email: "", phone: "", address: "" },
  });

  // Meta: checkout started. Fires once per visit to a non-empty cart — a
  // ref guard keeps React StrictMode's double-invoked effects (and any
  // re-render) from counting the same checkout twice.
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

  const onSubmit = async (values: CheckoutFormValues) => {
    if (items.length === 0) return;

    setLoading(true);
    setError("");

    try {
      const orderData = {
        customerName: values.name,
        email: values.email,
        phone: values.phone,
        deliveryLocation: {
          lat: deliveryPos.lat,
          lng: deliveryPos.lng,
          address: values.address,
        },
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          qty: item.quantity,
          size: item.size,
        })),
        totalPrice: totalPrice(),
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
      <p className="text-xs text-red-600 mt-1" role="alert">
        {t(errors[name]!.message ?? "checkout.error")}
      </p>
    ) : null;

  const fieldClass = (name: keyof CheckoutFormValues) =>
    `w-full border px-3 py-3 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-ring ${
      errors[name] ? "border-red-500" : "border-border"
    }`;

  if (redirecting) {
    return (
      <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24 text-center min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-charcoal mb-4" />
        <p className="text-sm text-muted-foreground">{t("order.loading")}</p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24 text-center">
        <h1 className="text-2xl md:text-3xl font-heading text-charcoal mb-3 md:mb-4">{t("checkout.title")}</h1>
        <p className="text-muted-foreground mb-6">{t("checkout.empty")}</p>
        <button
          onClick={() => router.push("/shop")}
          className="bg-burgundy text-white px-6 py-3 text-sm tracking-widest uppercase hover:bg-charcoal transition-colors"
        >
          {t("checkout.browseShop")}
        </button>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24 max-w-2xl">
        <h1 className="text-2xl md:text-3xl font-heading text-charcoal mb-6 md:mb-8">{t("checkout.title")}</h1>

        <div className="space-y-3 mb-8">
          {items.map((item) => (
            <div
              key={`${item.productId}-${item.size}`}
              className="flex justify-between text-sm"
            >
              <span>
                {item.name} ({t("checkout.size")}: {item.size}) x{item.quantity}
              </span>
              <span>{item.price * item.quantity} DH</span>
            </div>
          ))}
          <div className="border-t pt-3 flex justify-between font-medium text-lg">
            <span>{t("checkout.total")}</span>
            <span>{totalPrice()} DH</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label htmlFor="co-name" className="text-sm font-medium flex items-center gap-2 mb-1">
              <User className="w-4 h-4" /> {t("checkout.fullName")}
            </label>
            <input
              id="co-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              className={fieldClass("name")}
              placeholder={t("checkout.fullNamePlaceholder")}
              {...register("name")}
            />
            {fieldError("name")}
          </div>

          <div>
            <label htmlFor="co-email" className="text-sm font-medium flex items-center gap-2 mb-1">
              <Mail className="w-4 h-4" /> {t("checkout.email")} <span className="text-muted-foreground text-xs">({t("checkout.optional")})</span>
            </label>
            <input
              id="co-email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              className={fieldClass("email")}
              placeholder={t("checkout.emailPlaceholder")}
              {...register("email")}
            />
            {fieldError("email")}
          </div>

          <div>
            <label htmlFor="co-phone" className="text-sm font-medium flex items-center gap-2 mb-1">
              <Phone className="w-4 h-4" /> {t("checkout.phone")}
            </label>
            <input
              id="co-phone"
              type="tel"
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              className={fieldClass("phone")}
              placeholder={t("checkout.phonePlaceholder")}
              {...register("phone")}
            />
            {fieldError("phone")}
          </div>

          <div>
            <p className="text-sm font-medium flex items-center gap-2 mb-1">
              <MapPin className="w-4 h-4" /> {t("checkout.mapTitle")}
            </p>
            <p className="text-xs text-muted-foreground mb-2">
              {t("checkout.mapHint")}
            </p>
            <DeliveryMap position={deliveryPos} onPick={setDeliveryPos} />
          </div>

          <div>
            <label htmlFor="co-address" className="text-sm font-medium flex items-center gap-2 mb-1">
              {t("checkout.address")}
            </label>
            <textarea
              id="co-address"
              autoComplete="street-address"
              aria-invalid={Boolean(errors.address)}
              className={`${fieldClass("address")} min-h-[100px]`}
              placeholder={t("checkout.addressPlaceholder")}
              {...register("address")}
            />
            {fieldError("address")}
          </div>

          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-burgundy text-white py-3.5 text-sm tracking-widest uppercase hover:bg-charcoal transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> {t("checkout.processing")}
              </>
            ) : (
              t("checkout.placeOrder")
            )}
          </button>
        </form>
      </main>
  );
}
