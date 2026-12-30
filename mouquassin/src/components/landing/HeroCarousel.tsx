"use client";

import { HeroWordmark } from "@/components/landing/sections/hero/HeroWordmark";
import { useLocale } from "@/i18n/context";
import { assets } from "@/lib/assets";
import heroText from "@/locales/landing/hero.json";

type HeroLocale = "en" | "fr" | "ar";
const TEXT = heroText as Record<HeroLocale, { label: string; alt: string }>;

/** The real wordmark, trimmed and sized for the tile wall (light on transparent). */
const WORDMARK = assets.wordmark.replace("/upload/", "/upload/e_trim,w_1800/");

export function HeroCarousel() {
  const { locale, t } = useLocale();
  const text = TEXT[locale as HeroLocale] ?? TEXT.en;

  return (
    <HeroWordmark
      label={text.label}
      alt={text.alt}
      cta={{ label: t("hero.exploreCollection"), href: "/shop" }}
      scrollLabel={t("hero.scroll")}
      delay={1.2}
      wordmark={
        // eslint-disable-next-line @next/next/no-img-element
        <img src={WORDMARK} alt="" />
      }
    />
  );
}
