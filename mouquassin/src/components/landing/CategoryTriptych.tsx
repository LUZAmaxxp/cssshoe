"use client";

import { useEffect, useState } from "react";
import { CategoryIndex } from "@/components/landing/sections/categories/CategoryIndex";
import { useLandingText } from "@/lib/useLandingText";
import { LANDING_CATEGORIES } from "@/lib/landing-content";

/** The part of each photo that must stay visible: across, down. Change it when the photo changes. */
const FOCUS: Record<string, string> = { tuxedo: "50% 25%", moccasin: "40% 85%", accessories: "50% 45%" };

export function CategoryTriptych() {
  const lt = useLandingText();
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>({});

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/landing-media", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: { media?: Record<string, { url: string; mediaType: "image" | "video" }> }) => { if (data.media) setMedia(data.media); })
      .catch(() => { /* the pictures in the project are used */ });
    return () => controller.abort();
  }, []);

  const items = LANDING_CATEGORIES.map((c) => {
    const own = media[`category-${c.id}`];
    const photo = own?.mediaType === "image" ? own.url : undefined;
    return { id: c.id, name: lt(c.labelKey), href: c.href, image: photo || `/shoe3d/landing/categories/${c.id}.webp`, focus: photo ? FOCUS[c.id] : undefined };
  });

  return <CategoryIndex title={lt("categories.title")} items={items} />;
}
