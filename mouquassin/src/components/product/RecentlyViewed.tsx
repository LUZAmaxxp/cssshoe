"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useLocale } from "@/i18n/context";

type RVItem = { _id: string; slug?: string; name: string; price: number; image: string };

const KEY = "lyzane_recently_viewed";
const MAX = 6;

export function trackRecentlyViewed(item: RVItem) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(KEY);
    const list: RVItem[] = raw ? JSON.parse(raw) : [];
    const next = [item, ...list.filter((x) => x._id !== item._id)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
}

export function RecentlyViewed({ currentId }: { currentId: string }) {
  const { t } = useLocale();
  const [items] = useState<RVItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(KEY);
      const list: RVItem[] = raw ? JSON.parse(raw) : [];
      return list.filter((x) => x._id !== currentId).slice(0, 4);
    } catch {
      return [];
    }
  });

  if (items.length === 0) return null;

  return (
    <div className="mx-auto mt-16 max-w-[1400px] border-t border-border px-4 pt-10 sm:px-6 lg:px-8">
      <p className="text-[11px] text-muted-foreground">{t("product.recentlyViewed")}</p>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {items.map((rp) => (
          <Link key={rp._id} href={`/shop/${rp.slug || rp._id}`} className="group">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#f5f2ed]">
              {rp.image ? (
                <Image
                  src={rp.image}
                  alt={rp.name}
                  fill
                  className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:scale-[1.03]"
                  sizes="(max-width: 768px) 45vw, 25vw"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center font-heading text-3xl text-muted-foreground/40">
                  M
                </div>
              )}
            </div>
            <div className="mt-3">
              <h3 className="text-sm text-charcoal transition-colors group-hover:text-brass-ink">
                {rp.name}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{rp.price} DH</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
