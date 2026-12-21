"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/i18n/context";

export type LandingTextValue = string | Partial<Record<"en" | "ar" | "fr", string>>;
export type LandingTextMap = Record<string, LandingTextValue>;

let cached: LandingTextMap | null = null;
let inflight: Promise<LandingTextMap> | null = null;

async function loadLandingContent(): Promise<LandingTextMap> {
  if (cached) return cached;
  if (!inflight) {
    inflight = fetch("/api/landing-content", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return {};
        const data = (await res.json()) as { data?: LandingTextMap };
        return data.data && typeof data.data === "object" ? data.data : {};
      })
      .catch(() => ({}))
      .then((data) => {
        cached = data;
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

function pick(value: LandingTextValue | undefined, locale: "en" | "ar" | "fr"): string | undefined {
  if (typeof value === "string") {
    // legacy single-value override: treat as English only
    return locale === "en" ? (value.trim() || undefined) : undefined;
  }
  if (!value || typeof value !== "object") return undefined;
  const v = value[locale];
  if (typeof v === "string" && v.trim()) return v;
  return undefined;
}

export function useLandingText() {
  const { t, locale } = useLocale();
  const [overrides, setOverrides] = useState<LandingTextMap>(cached ?? {});

  useEffect(() => {
    let cancelled = false;
    loadLandingContent().then((data) => {
      if (!cancelled) setOverrides(data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (key: string) => {
    const v = pick(overrides[key], locale as "en" | "ar" | "fr");
    return v ?? t(key);
  };
}

export function invalidateLandingContentCache() {
  cached = null;
}

export async function fetchLandingTextMap(): Promise<LandingTextMap> {
  cached = null;
  return loadLandingContent();
}
