"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/i18n/context";
import { useLandingText } from "@/lib/useLandingText";
import { LandingImage } from "@/components/landing/LandingImage";
import type { ShopProduct } from "@/lib/types";

type ArrivalItem = {
  key: string;
  image?: string;
  href: string;
  name: string;
  price?: number;
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function NewArrivals() {
  const { dir } = useLocale();
  const lt = useLandingText();
  const reduce = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLUListElement>(null);
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [media, setMedia] = useState<Record<string, { url: string; mediaType: "image" | "video" }>>({});
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch("/api/products?sort=newest&limit=5&hideOos=1", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Product request failed: ${res.status}`);
        return res.json();
      })
      .then((data: { products?: unknown }) => {
        if (!active) return;
        const list = Array.isArray(data.products) ? (data.products as ShopProduct[]).slice(0, 5) : [];
        setProducts(list);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setProducts([]);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { media?: Record<string, { url: string; mediaType: "image" | "video" }> };
        if (!cancelled && data.media) setMedia(data.media);
      } catch {
      } finally {
        if (!cancelled) setMediaLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const arrivalSlots = ["arrivals-01", "arrivals-02", "arrivals-03", "arrivals-04", "arrivals-05"];
  const items: ArrivalItem[] = arrivalSlots
    .map((slotId, index) => {
      const slotMedia = media[slotId];
      const product = products?.[index];
      const image = slotMedia?.url;
      if (!image) return null;
      return {
        key: slotId,
        image,
        href: product ? `/shop/${product.slug ?? product._id}` : "/shop",
        name: product?.name || lt("newArrivals.title"),
        price: product?.price,
      } as ArrivalItem;
    })
    .filter((v): v is ArrivalItem => Boolean(v));

  const count = items.length;
  const hasProducts = count > 0;

  useEffect(() => {
    if (count === 0) return;
    if (activeIndex > count - 1) setActiveIndex(0);
  }, [count, activeIndex]);

  useEffect(() => {
    if (count === 0) return;
    const row = rowRef.current;
    if (!row) return;
    const updateActive = () => {
      const isScrollable = row.scrollWidth > row.clientWidth + 8;
      if (!isScrollable) return; // desktop: state drives the active card
      const rowRect = row.getBoundingClientRect();
      const rowCenter = rowRect.left + rowRect.width / 2;
      let nextIndex = 0;
      let closest = Infinity;
      Array.from(row.children).forEach((child, index) => {
        const rect = (child as HTMLElement).getBoundingClientRect();
        if (rect.width === 0) return;
        const distance = Math.abs(rect.left + rect.width / 2 - rowCenter);
        if (distance < closest) {
          closest = distance;
          nextIndex = index;
        }
      });
      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };
    const frame = requestAnimationFrame(updateActive);
    row.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      cancelAnimationFrame(frame);
      row.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [count]);

  const goTo = (index: number) => {
    if (count === 0) return;
    const next = (index + count) % count;
    setActiveIndex(next);
    const row = rowRef.current;
    const child = row?.children[next] as HTMLElement | undefined;
    if (row && child && row.scrollWidth > row.clientWidth + 8) {
      const left = child.offsetLeft - (row.clientWidth - child.clientWidth) / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: reduce ? "auto" : "smooth" });
    }
  };

  useEffect(() => {
    if (reduce || paused || count <= 1 || !inView) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % count;
        const row = rowRef.current;
        const child = row?.children[next] as HTMLElement | undefined;
        // Only auto-scroll the horizontal row on mobile when it's actually scrollable.
        // Never use scrollIntoView here (it can pull the page vertically).
        if (row && child && row.scrollWidth > row.clientWidth + 8) {
          const left = child.offsetLeft - (row.clientWidth - child.clientWidth) / 2;
          row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
        }
        return next;
      });
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused, count, reduce, inView]);

  if (mediaLoaded && !hasProducts) return null;

  const progress = count > 0 ? ((activeIndex + 1) / count) * 100 : 0;

  return (
    <section
      ref={sectionRef}
      id="new-arrivals"
      aria-busy={products === null && !mediaLoaded ? true : undefined}
      className="overflow-hidden bg-cream py-20 md:py-28"
    >
      <motion.div
        className="mx-auto max-w-[1400px] px-6 md:px-12"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}
      >
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-brass-dark">
              {lt("newArrivals.eyebrow")}
            </p>
            <h2 className="mt-4 font-heading text-4xl leading-[1.05] text-charcoal md:text-5xl">
              {lt("newArrivals.title")}
            </h2>
          </div>

          {count > 1 && (
            <div className="hidden items-center gap-3 md:flex">
              <button
                type="button"
                onClick={() => { setPaused(true); goTo(activeIndex - 1); }}
                aria-label="Previous"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-charcoal/15 text-charcoal transition-colors duration-300 hover:border-charcoal hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => { setPaused(true); goTo(activeIndex + 1); }}
                aria-label="Next"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-charcoal/15 text-charcoal transition-colors duration-300 hover:border-charcoal hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
              >
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div
          className="mt-10 md:mt-14"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <ul
            ref={rowRef}
            className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:gap-6 md:overflow-visible md:pb-0"
          >
            {items.map((item, index) => {
              const isActive = index === activeIndex;
              const distance = Math.abs(index - activeIndex);
              const desktopScale = isActive ? 1 : distance === 1 ? 0.985 : 0.97;
              const desktopOpacity = isActive ? 1 : distance === 1 ? 0.82 : 0.62;
              const desktopY = isActive ? 0 : distance === 1 ? 6 : 10;

              return (
                <motion.li
                  key={item.key}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : Math.min(index * 0.08, 0.24), ease: EASE }}
                  className="w-[78vw] max-w-[340px] shrink-0 snap-center sm:w-[46vw] md:w-0 md:max-w-none md:flex-1"
                >
                  <motion.div
                    animate={reduce || !isDesktop ? { scale: 1, opacity: 1, y: 0 } : { scale: desktopScale, opacity: desktopOpacity, y: desktopY }}
                    transition={{ duration: 1.1, ease: EASE }}
                    className="md:origin-bottom md:will-change-transform"
                  >
                    <Link
                      href={item.href}
                      aria-label={item.name}
                      onClick={() => setActiveIndex(index)}
                      className="group block focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-4"
                    >
                      <div className="relative aspect-[4/5] overflow-hidden bg-[#e8e2d8]">
                        <LandingImage
                          src={item.image}
                          alt={item.name}
                          sizes="(max-width: 768px) 78vw, (max-width: 1200px) 33vw, 420px"
                          priority={index === 0}
                          className="transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                          monogramClassName="text-4xl"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-charcoal/25 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:opacity-0" />
                      </div>

                      <div className="mt-4 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className={`font-heading text-[1.35rem] leading-tight text-charcoal transition-colors duration-300 ${isActive ? "text-charcoal" : "md:text-charcoal/75"}`}>
                            {item.name}
                          </p>
                          {typeof item.price === "number" && (
                            <p className="mt-1.5 text-[11px] tracking-[0.14em] text-muted-foreground" dir="ltr">
                              {item.price} DH
                            </p>
                          )}
                        </div>
                        <span className={`mt-1 hidden text-[11px] tracking-[0.18em] text-brass-dark transition-opacity duration-500 md:block ${isActive ? "opacity-100" : "opacity-0"}`}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                </motion.li>
              );
            })}
          </ul>
        </div>

        {count > 1 && (
          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center gap-2 md:hidden">
              {items.map((item, index) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => { setPaused(true); goTo(index); }}
                  aria-label={item.name}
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

            <div className="hidden h-px flex-1 bg-charcoal/10 md:block">
              <div
                className="h-px bg-brass transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="ml-auto hidden items-center gap-2 text-[11px] tracking-[0.18em] text-muted-foreground md:flex" dir="ltr">
              <span className="text-charcoal">{String(activeIndex + 1).padStart(2, "0")}</span>
              <span>/</span>
              <span>{String(count).padStart(2, "0")}</span>
            </div>
          </div>
        )}

        <div className="mt-12 flex justify-center md:justify-start">
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 border-b border-charcoal/30 pb-1 text-[11px] uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:border-charcoal hover:text-brass-dark focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            {lt("newArrivals.cta")}
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
