"use client";

import { useLocale } from "@/i18n/context";
import { SplitFeature } from "@/components/landing/SplitFeature";
import { BrandGrid } from "@/components/landing/BrandGrid";

export function LandingSections() {
  const { t } = useLocale();

  return (
    <>
      <BrandGrid />

      <SplitFeature
        variant="statement"
        title={t("splitFeature.title")}
        occasions={t("splitFeature.occasions")}
        ctaLabel={t("splitFeature.cta")}
        ctaHref="/shop"
      />
    </>
  );
}
