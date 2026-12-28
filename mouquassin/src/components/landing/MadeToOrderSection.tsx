"use client";

import { MadeToOrder } from "@/components/landing/sections/made-to-order/MadeToOrder";
import { useLocale } from "@/i18n/context";
import { READY_DESIGNS, craftHref } from "@/lib/craft";
import madeText from "@/locales/landing/made-to-order.json";

type MadeLocale = "en" | "fr" | "ar";
const TEXT = madeText as unknown as Record<
  MadeLocale,
  Parameters<typeof MadeToOrder>[0]["strings"]
>;

export function MadeToOrderSection() {
  const { locale } = useLocale();
  const lang = (locale as MadeLocale) in TEXT ? (locale as MadeLocale) : "en";
  const designs = READY_DESIGNS.map((d) => ({ id: d.id, href: craftHref(d.design) }));
  return <MadeToOrder strings={TEXT[lang]} designs={designs} />;
}
