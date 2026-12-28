"use client";

import { useEffect, useState } from "react";
import { CategoryIndex } from "@/components/landing/sections/categories/CategoryIndex";
import { useLandingText } from "@/lib/useLandingText";
import { LANDING_CATEGORIES } from "@/lib/landing-content";

export function CategoryTriptych() {
  const lt = useLandingText();
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>(
    {}
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          media?: Record<string, { url: string; mediaType: "image" | "video" }>;
        };
        if (!cancelled && data.media) setMedia(data.media);
      } catch {
        // keep fallback pictures
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = LANDING_CATEGORIES.map((c) => ({
    id: c.id,
    name: lt(c.labelKey),
    href: c.href,
    image: media[`category-${c.id}`]?.url || `/shoe3d/landing/categories/${c.id}.webp`,
  }));

  return <CategoryIndex title={lt("categories.title")} items={items} />;
}
