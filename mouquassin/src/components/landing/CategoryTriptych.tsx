"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/i18n/context";
import { useLandingText } from "@/lib/useLandingText";
import { LandingImage } from "@/components/landing/LandingImage";
import { LANDING_CATEGORIES } from "@/lib/landing-content";

const EASE = [0.22, 1, 0.36, 1] as const;

export function CategoryTriptych() {
  const { t } = useLocale();
  const lt = useLandingText();
  const reduce = useReducedMotion() ?? false;
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>({});
  const rowRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { media?: Record<string, { url: string; mediaType: "image" | "video" }> };
        if (!cancelled && data.media) setMedia(data.media);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const updateActive = () => {
      if (row.scrollWidth <= row.clientWidth + 8) return;
      const rowRect = row.getBoundingClientRect();
      const center = rowRect.left + rowRect.width / 2;
      let next = 0;
      let closest = Infinity;
      Array.from(row.children).forEach((child, index) => {
        const rect = (child as HTMLElement).getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - center);
        if (dist < closest) { closest = dist; next = index; }
      });
      setActiveIndex((prev) => (prev === next ? prev : next));
    };
    row.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      row.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  const goTo = (index: number) => {
    const row = rowRef.current;
    const child = row?.children[index] as HTMLElement | undefined;
    if (!row || !child) return;
    const left = child.offsetLeft - (row.clientWidth - child.clientWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
    setActiveIndex(index);
  };

  return (
    <section id="categories" className="bg-cream py-20 md:py-28">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: reduce ? 0 : 0.8, ease: EASE }}
          className="mb-10 flex items-end justify-between gap-6 md:mb-14"
        >
          <div>
            <h2 className="font-heading text-4xl leading-[1.05] text-charcoal md:text-5xl">
              {lt("categories.title")}
            </h2>
          </div>

        </motion.div>

        <ul
          ref={rowRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:pb-0"
        >
          {LANDING_CATEGORIES.map((category, index) => (
            <motion.li
              key={category.id}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{
                duration: reduce ? 0 : 0.9,
                delay: reduce ? 0 : index * 0.12,
                ease: EASE,
              }}
              className="w-[82vw] max-w-[360px] shrink-0 snap-center md:w-auto md:max-w-none"
            >
              <Link
                href={category.href}
                className="group relative block aspect-[4/5] overflow-hidden bg-[#e8e2d8] focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-4"
              >
                <LandingImage
                  src={media[`category-${category.id}`]?.url || category.image}
                  alt={t(category.altKey)}
                  sizes="(max-width: 768px) 82vw, 33vw"
                  priority={index === 0}
                  className="transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  monogramClassName="text-5xl"
                />

                <div className="pointer-events-none absolute inset-0 bg-charcoal/0 transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-charcoal/10 motion-reduce:transition-none" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-charcoal/55 via-charcoal/10 to-transparent" />

                <div className="pointer-events-none absolute left-5 top-5 md:left-6 md:top-6">
                  <span className="text-[11px] tracking-[0.2em] text-cream/75" dir="ltr">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                  <div className="translate-y-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 motion-reduce:transition-none">
                    <p className="font-heading text-2xl leading-none text-cream md:text-[2rem]">
                      {lt(category.labelKey)}
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="h-px w-8 bg-cream/50 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-12 group-hover:bg-brass motion-reduce:transition-none" />
                      <span className="inline-flex items-center text-cream/80 transition-all duration-500 group-hover:translate-x-1 group-hover:text-cream rtl:group-hover:-translate-x-1 motion-reduce:transition-none">
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </motion.li>
          ))}
        </ul>

        <div className="mt-5 flex items-center gap-2 md:hidden">
          {LANDING_CATEGORIES.map((category, index) => (
            <button
              key={category.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={lt(category.labelKey)}
              aria-current={index === activeIndex ? "true" : undefined}
              className="flex h-10 w-10 items-center justify-center focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full transition-all duration-500 ${index === activeIndex ? "w-6 bg-charcoal" : "w-1.5 bg-charcoal/25"}`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
