"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/i18n/context";
import { FOOT_LENGTH_TO_EU_SIZE } from "@/lib/store-config";

export function SizeHelper({ availableSizes, onSelect, selectedSize }: { availableSizes: string[]; onSelect?: (size: string) => void; selectedSize?: string }) {
  const { t } = useLocale();
  const [cm, setCm] = useState(25);

  useEffect(() => {
    if (!selectedSize) return;
    const eu = Number(selectedSize);
    if (Number.isNaN(eu)) return;
    const match = FOOT_LENGTH_TO_EU_SIZE.find((row) => row.eu === eu);
    if (match) setCm(match.cm);
  }, [selectedSize]);

  const suggestion = useMemo(() => {
    // Approximate mapping - OWNER MUST CONFIRM against atelier lasts.
    let best = FOOT_LENGTH_TO_EU_SIZE[0];
    for (const row of FOOT_LENGTH_TO_EU_SIZE) {
      if (Math.abs(row.cm - cm) < Math.abs(best.cm - cm)) best = row;
    }
    const exact = availableSizes.includes(String(best.eu));
    // find nearest available if exact missing
    let recommended = String(best.eu);
    if (!exact && availableSizes.length > 0) {
      const nums = availableSizes.map((s) => Number(s)).filter((n) => !Number.isNaN(n));
      if (nums.length > 0) {
        recommended = String(nums.reduce((a,b)=> Math.abs(b-best.eu) < Math.abs(a-best.eu) ? b : a, nums[0]));
      }
    }
    return { eu: best.eu, recommended, available: availableSizes.includes(recommended) };
  }, [cm, availableSizes]);

  return (
    <div className="mt-4 border border-border bg-[#faf7f2] p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal">{t("product.findMySize")}</p>
      <p className="mt-2 text-xs text-muted-foreground">{t("product.findMySizeNote")}</p>
      <label className="mt-4 block text-xs text-muted-foreground">
        {t("product.footLength")}: <span className="text-charcoal">{cm.toFixed(1)} cm</span>
        <input
          type="range"
          min={23}
          max={30}
          step={0.5}
          value={cm}
          onChange={(e) => setCm(Number(e.target.value))}
          className="mt-2 w-full accent-[#c9a876]"
          aria-label={t("product.footLength")}
        />
      </label>
      <div className="mt-3 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted-foreground">{t("product.suggestedSize")}</p>
          <p className="mt-1 font-heading text-2xl text-charcoal">EU {suggestion.recommended}</p>
        </div>
        <div className="text-end">
          <p className={`text-xs ${suggestion.available ? "text-muted-foreground" : "text-burgundy"}`}>
            {suggestion.available ? t("product.sizeAvailable") : t("product.sizeUnavailable")}
          </p>
          {suggestion.available && onSelect && (
            <button type="button" onClick={() => onSelect(suggestion.recommended)} className="mt-2 text-[11px] uppercase tracking-[0.12em] text-charcoal underline decoration-border underline-offset-4 hover:text-brass-dark">
              {t("product.selectSize")} EU {suggestion.recommended}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
