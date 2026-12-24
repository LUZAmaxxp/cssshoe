"use client";

import { useLocale } from "@/i18n/context";
import { formatNumber, type ReviewStats } from "@/lib/review-utils";
import { FIT_MIN_RESPONSES } from "@/lib/store-config";

export function FitMeter({ fit }: { fit: ReviewStats["fit"] }) {
  const { t, locale, dir } = useLocale();
  if (fit.total < FIT_MIN_RESPONSES) return null;

  const position = Math.min(100, Math.max(0, ((fit.true * 0.5 + fit.large) / fit.total) * 100));
  const sentence = t("product.reviewsFitSentence")
    .replace("{count}", formatNumber(fit.true, locale))
    .replace("{total}", formatNumber(fit.total, locale));

  return (
    <div className="mt-6 border-t border-border pt-6">
      <h3 className="font-heading text-xl text-charcoal">{t("product.reviewsHowItFits")}</h3>
      <div role="img" aria-label={sentence} className="relative mt-4 h-6">
        <span
          className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border"
          aria-hidden="true"
        />
        <span className="absolute inset-y-0 start-[30%] w-[40%] bg-brass/15" aria-hidden="true" />
        <span
          className="absolute top-1/2 h-4 w-4 rounded-full border-2 border-brass bg-cream shadow-sm"
          style={{
            insetInlineStart: `${position}%`,
            transform: dir === "rtl" ? "translate(50%, -50%)" : "translate(-50%, -50%)",
          }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] leading-4 text-muted-foreground">
        <span className="text-start">{t("product.reviewsRunsSmall")}</span>
        <span className="text-center">{t("product.reviewsTrueToSize")}</span>
        <span className="text-end">{t("product.reviewsRunsLarge")}</span>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{sentence}</p>
    </div>
  );
}
