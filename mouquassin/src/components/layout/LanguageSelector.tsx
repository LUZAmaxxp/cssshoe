"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { useLocale } from "@/i18n/context";
import { locales, localeMetadata, Locale } from "@/i18n/config";
import { assets } from "@/lib/assets";

function hasLocaleCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim().startsWith("locale="));
}

const flagEmoji: Record<Locale, string> = {
  en: "🇬🇧",
  ar: "🇲🇦",
  fr: "🇫🇷",
};

export function LanguageSelector() {
  const { setLocale } = useLocale();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion() ?? false;
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  // Storefront onboarding only — the admin is English-only, so the picker
  // must never cover the dashboard or the login form.
  const isAdmin = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    if (isAdmin) return;
    // Skip the first-visit gate for automated browsers so visual/interaction tests can run.
    if (typeof navigator !== 'undefined' && (navigator as unknown as { webdriver?: boolean }).webdriver) return;
    if (!hasLocaleCookie()) {
      // Cookie is unavailable during SSR; must flip visibility after mount
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
    }
  }, [isAdmin]);

  const handleSelect = (locale: Locale) => {
    setLocale(locale);
    if (reduceMotion) {
      setVisible(false);
      return;
    }
    setFading(true);
    setTimeout(() => setVisible(false), 400);
  };

  if (!visible || isAdmin) return null;

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-charcoal px-6 ${
        reduceMotion ? "" : "transition-opacity duration-400"
      } ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {/* Brand */}
      <div
        className={`mb-12 text-center ${reduceMotion ? "" : "animate-[fadeInUp_0.6s_ease_0.2s_both]"}`}
      >
        <Image
          src={assets.logo}
          alt="Lyzane"
          width={80}
          height={80}
          className="w-16 h-16 mx-auto mb-4"
          priority
        />
        <Image
          src={assets.wordmark}
          alt="Lyzane"
          width={400}
          height={80}
          className="h-8 md:h-10 w-auto mx-auto"
          priority
        />
        <p className="text-cream/40 text-[10px] mt-4">Choose your language</p>
      </div>

      {/* Language options */}
      <div className="flex flex-col gap-4 w-full max-w-xs">
        {locales.map((locale, i) => (
          <button
            key={locale}
            onClick={() => handleSelect(locale)}
            className={`group flex w-full items-center gap-4 border border-cream/15 px-5 py-4 transition-colors duration-300 hover:border-brass hover:bg-cream/5 ${reduceMotion ? "" : "animate-[fadeInUp_0.5s_ease_both]"}`}
            style={reduceMotion ? undefined : { animationDelay: `${0.4 + i * 0.1}s` }}
          >
            <span className="text-2xl">{flagEmoji[locale]}</span>
            <div className="text-left">
              <p className="text-cream text-sm">{localeMetadata[locale].name}</p>
              <p className="text-cream/30 text-[10px] mt-0.5">
                {locale === "en" && "English"}
                {locale === "ar" && "Arabic"}
                {locale === "fr" && "Français"}
              </p>
            </div>
            <span className="ml-auto text-cream/20 group-hover:text-brass transition-colors text-lg">
              ›
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
