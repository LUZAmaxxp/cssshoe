"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/i18n/context";
import { FOOT_LENGTH_TO_EU_SIZE } from "@/lib/store-config";

const MIN_CM = Math.min(...FOOT_LENGTH_TO_EU_SIZE.map((row) => row.minCm));
const MAX_CM = Math.max(...FOOT_LENGTH_TO_EU_SIZE.map((row) => row.maxCm));
const DEFAULT_CM = FOOT_LENGTH_TO_EU_SIZE[0]?.cm ?? 26;

function footLengthForSize(size?: string): number | undefined {
  if (!size) return undefined;
  const eu = Number(size);
  if (Number.isNaN(eu)) return undefined;
  return FOOT_LENGTH_TO_EU_SIZE.find((row) => row.eu === eu)?.cm;
}

function closestRangeDistance(cm: number, row: (typeof FOOT_LENGTH_TO_EU_SIZE)[number]): number {
  if (cm < row.minCm) return row.minCm - cm;
  if (cm > row.maxCm) return cm - row.maxCm;
  return 0;
}

export function SizeHelper({
  availableSizes,
  onSelect,
  selectedSize,
}: {
  availableSizes: string[];
  onSelect?: (size: string) => void;
  selectedSize?: string;
}) {
  const { t } = useLocale();
  // Slider adjustment is scoped to the size it was made for; picking a size resets it.
  const [cmOverride, setCmOverride] = useState<{ size?: string; cm: number } | null>(null);
  const sizeCm = footLengthForSize(selectedSize);
  const cm =
    cmOverride && cmOverride.size === selectedSize ? cmOverride.cm : (sizeCm ?? DEFAULT_CM);
  const setCm = (next: number) => setCmOverride({ size: selectedSize, cm: next });

  const suggestion = useMemo(() => {
    // Prefer a row whose confirmed range contains the foot length; otherwise the nearest range.
    const inRange = FOOT_LENGTH_TO_EU_SIZE.find(
      (row) => cm >= row.minCm - 1e-9 && cm <= row.maxCm + 1e-9
    );
    let best = inRange ?? FOOT_LENGTH_TO_EU_SIZE[0];
    if (!inRange) {
      let bestDistance = closestRangeDistance(cm, best);
      for (const row of FOOT_LENGTH_TO_EU_SIZE) {
        const distance = closestRangeDistance(cm, row);
        if (distance < bestDistance) {
          best = row;
          bestDistance = distance;
        }
      }
    }
    const exact = availableSizes.includes(String(best.eu));
    // find nearest available if exact missing
    let recommended = String(best.eu);
    if (!exact && availableSizes.length > 0) {
      const nums = availableSizes.map((s) => Number(s)).filter((n) => !Number.isNaN(n));
      if (nums.length > 0) {
        recommended = String(
          nums.reduce((a, b) => (Math.abs(b - best.eu) < Math.abs(a - best.eu) ? b : a), nums[0])
        );
      }
    }
    return { eu: best.eu, recommended, available: availableSizes.includes(recommended) };
  }, [cm, availableSizes]);

  return (
    <div className="mt-4 border border-border bg-[#faf7f2] p-4">
      <p className="text-[11px] text-charcoal">{t("product.findMySize")}</p>
      <p className="mt-2 text-xs text-muted-foreground">{t("product.findMySizeNote")}</p>
      <label className="mt-4 block text-xs text-muted-foreground">
        {t("product.footLength")}: <span className="text-charcoal">{cm.toFixed(1)} cm</span>
        <input
          type="range"
          min={MIN_CM}
          max={MAX_CM}
          step={0.1}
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
          <p
            className={`text-xs ${suggestion.available ? "text-muted-foreground" : "text-burgundy"}`}
          >
            {suggestion.available ? t("product.sizeAvailable") : t("product.sizeUnavailable")}
          </p>
          {suggestion.available && onSelect && (
            <button
              type="button"
              onClick={() => onSelect(suggestion.recommended)}
              className="mt-2 inline-flex min-h-11 items-center text-[11px] text-charcoal underline decoration-border underline-offset-4 hover:text-brass-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            >
              {t("product.selectSize")} EU {suggestion.recommended}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
