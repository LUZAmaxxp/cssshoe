"use client";

import { SevenParts } from "@/components/landing/sections/parts/SevenParts";
import { useLocale } from "@/i18n/context";
import partsText from "@/locales/landing/parts.json";

type PartLocale = "en" | "fr" | "ar";
const TEXT = partsText as unknown as Record<PartLocale, Parameters<typeof SevenParts>[0]["strings"]>;

export function SevenPartsSection() {
  const { locale } = useLocale();
  const lang = (locale as PartLocale) in TEXT ? (locale as PartLocale) : "en";
  return <SevenParts key={lang} strings={TEXT[lang]} href="#craft" />;
}
