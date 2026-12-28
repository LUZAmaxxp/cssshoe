"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useLocale } from "@/i18n/context";
import { useOverlay } from "@/components/ui/useOverlay";

interface ProductGalleryProps {
  images: string[];
  name: string;
  onIndexChange?: (index: number) => void;
}

export function ProductGallery({ images, name, onIndexChange }: ProductGalleryProps) {
  const { t } = useLocale();
  const [selected, setSelected] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const reduce = useReducedMotion() ?? false;
  const mobileRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const tiltCardRef = useRef<HTMLDivElement>(null);
  const tiltGlowRef = useRef<HTMLDivElement>(null);
  const tiltTarget = useRef({ rx: 0, ry: 0, scale: 1, gx: 50, gy: 50 });
  const tiltCurrent = useRef({ rx: 0, ry: 0, scale: 1, gx: 50, gy: 50 });
  const tiltVel = useRef({ rx: 0, ry: 0, scale: 0, gx: 0, gy: 0 });
  const tiltRaf = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const closeLightbox = useCallback(() => setFullscreen(false), []);
  const { dialogProps } = useOverlay({
    open: fullscreen,
    onClose: closeLightbox,
    panelRef,
  });

  const count = images.length;
  const safeSelected = count === 0 ? 0 : Math.min(selected, count - 1);

  const go = (next: number) => {
    if (count === 0) return;
    const idx = (next + count) % count;
    setSelected(idx);
    onIndexChange?.(idx);
  };
  const prev = () => go(safeSelected - 1);
  const next = () => go(safeSelected + 1);

  useEffect(() => {
    if (!fullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setSelected((s) => (count === 0 ? 0 : (s - 1 + count) % count));
      if (e.key === "ArrowRight") setSelected((s) => (count === 0 ? 0 : (s + 1) % count));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreen, count]);

  useEffect(() => {
    const el = mobileRef.current;
    if (!el) return;
    const onScroll = () => {
      const w = el.clientWidth;
      if (!w) return;
      const idx = Math.round(el.scrollLeft / w);
      const clamped = Math.max(0, Math.min(count - 1, idx));
      if (clamped !== safeSelected) {
        setSelected(clamped);
        onIndexChange?.(clamped);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [count, safeSelected, onIndexChange]);

  const canTilt = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !reduce;

  const applyTiltFrame = () => {
    const card = tiltCardRef.current;
    const glow = tiltGlowRef.current;
    if (!card) return;
    const c = tiltCurrent.current;
    card.style.transform = `perspective(1200px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) scale(${c.scale})`;
    if (glow) {
      glow.style.background = `radial-gradient(circle at ${c.gx}% ${c.gy}%, rgba(255,255,255,0.16), transparent 45%)`;
    }
  };

  const stopTiltRaf = () => {
    if (tiltRaf.current !== null) {
      cancelAnimationFrame(tiltRaf.current);
      tiltRaf.current = null;
    }
  };

  const startTiltRaf = () => {
    if (tiltRaf.current !== null) return;
    const stiffness = 150;
    const damping = 20;
    const mass = 0.5;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032); // cap dt
      last = now;
      const t = tiltTarget.current;
      const c = tiltCurrent.current;
      const v = tiltVel.current;
      let moving = false;
      (["rx", "ry", "scale", "gx", "gy"] as const).forEach((k) => {
        const disp = c[k] - t[k];
        const spring = -stiffness * disp;
        const damper = -damping * v[k];
        const acc = (spring + damper) / mass;
        v[k] += acc * dt;
        c[k] += v[k] * dt;
        if (Math.abs(c[k] - t[k]) > 0.01 || Math.abs(v[k]) > 0.01) moving = true;
      });
      applyTiltFrame();
      if (moving) {
        tiltRaf.current = requestAnimationFrame(step);
      } else {
        // snap to target
        (["rx", "ry", "scale", "gx", "gy"] as const).forEach((k) => {
          c[k] = t[k];
          v[k] = 0;
        });
        applyTiltFrame();
        tiltRaf.current = null;
      }
    };
    tiltRaf.current = requestAnimationFrame(step);
  };

  useEffect(() => () => stopTiltRaf(), []);

  const onTiltMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt() || !tiltRef.current) return;
    const r = tiltRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5
    const py = (e.clientY - r.top) / r.height - 0.5;
    tiltTarget.current.rx = py * -6;
    tiltTarget.current.ry = px * 6;
    tiltTarget.current.scale = 1.01;
    tiltTarget.current.gx = (px + 0.5) * 100;
    tiltTarget.current.gy = (py + 0.5) * 100;
    startTiltRaf();
  };
  const onTiltLeave = () => {
    tiltTarget.current = { rx: 0, ry: 0, scale: 1, gx: 50, gy: 50 };
    startTiltRaf();
  };

  const scrollToMobile = (idx: number) => {
    const el = mobileRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
    setSelected(idx);
    onIndexChange?.(idx);
  };

  const lightbox =
    fullscreen && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[100] bg-black/95">
            <button
              type="button"
              tabIndex={-1}
              aria-label={t("gallery.closeGallery")}
              onClick={closeLightbox}
              className="absolute inset-0 h-full w-full cursor-default"
            />
            <div
              ref={panelRef}
              {...dialogProps}
              aria-labelledby="gallery-title"
              className="pointer-events-none relative z-[1] h-full w-full"
            >
              <h2 id="gallery-title" className="sr-only">
                {t("gallery.imageGallery")}
              </h2>
              <button
                onClick={closeLightbox}
                className="pointer-events-auto fixed right-4 top-4 z-[101] flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                aria-label={t("gallery.closeGallery")}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="relative flex h-full w-full items-center justify-center p-4 md:p-16">
                {images[safeSelected] && (
                  <Image
                    src={images[safeSelected]}
                    alt={name}
                    fill
                    className="object-contain"
                    sizes="100vw"
                    priority
                  />
                )}
              </div>
              {count > 1 && (
                <>
                  <button
                    onClick={prev}
                    className="pointer-events-auto fixed left-4 top-1/2 z-[101] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    aria-label={t("gallery.previousImage")}
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    onClick={next}
                    className="pointer-events-auto fixed right-4 top-1/2 z-[101] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    aria-label={t("gallery.nextImage")}
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <div
                    className="fixed bottom-6 left-1/2 z-[101] -translate-x-1/2 rounded-full bg-black/60 px-4 py-1.5 text-xs text-white"
                    dir="ltr"
                  >
                    {safeSelected + 1} / {count}
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  if (count === 0) {
    return (
      <div className="relative aspect-[4/5] w-full bg-[#f5f2ed]">
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/50 font-heading text-6xl">
          M
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:grid md:grid-cols-[72px_minmax(0,1fr)] md:gap-4">
        {count > 1 ? (
          <div className="flex flex-col gap-3">
            {images.map((img, i) => (
              <button
                key={img + i}
                type="button"
                onClick={() => go(i)}
                aria-label={t("gallery.imageN").replace("{n}", String(i + 1))}
                aria-current={i === safeSelected ? "true" : undefined}
                className={`relative aspect-[4/5] w-[72px] overflow-hidden border transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${i === safeSelected ? "border-charcoal" : "border-transparent opacity-60 hover:opacity-100"}`}
              >
                <Image src={img} alt="" fill className="object-cover" sizes="72px" />
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}
        <div
          data-pdp-main-image="true"
          className="relative aspect-[4/5] overflow-hidden bg-[#f5f2ed]"
        >
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="absolute inset-0 z-[1] cursor-zoom-in focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-[-4px]"
            aria-label={t("gallery.openGallery")}
          >
            <span className="sr-only">Open image gallery</span>
          </button>
          <div
            ref={tiltRef}
            onPointerMove={onTiltMove}
            onPointerLeave={onTiltLeave}
            className="absolute inset-0"
            style={{ perspective: 1200 }}
          >
            <div
              ref={tiltCardRef}
              className="absolute inset-0"
              style={{
                transform: "perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",
                transformStyle: "preserve-3d",
                willChange: "transform",
              }}
            >
              {images[safeSelected] && (
                <Image
                  src={images[safeSelected]}
                  alt={name}
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 60vw, 720px"
                />
              )}
              {!reduce && (
                <div
                  ref={tiltGlowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[2]"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.16), transparent 45%)",
                    opacity: 0.9,
                  }}
                />
              )}
            </div>
          </div>
          <div
            className="pointer-events-none absolute bottom-4 left-4 z-10 rounded-full bg-cream/92 px-3 py-1.5 text-[10px] text-charcoal"
            dir="ltr"
          >
            {safeSelected + 1} / {count}
          </div>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream/92 text-charcoal shadow-sm transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            aria-label={t("gallery.zoomImage")}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile */}
      <div className="md:hidden">
        <div className="relative bg-[#f5f2ed]">
          <div
            ref={mobileRef}
            className="flex snap-x snap-mandatory overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label={t("gallery.productImages")}
          >
            {images.map((img, i) => (
              <div key={img + i} className="relative aspect-[4/5] w-full shrink-0 snap-center">
                <button
                  type="button"
                  className="absolute inset-0 z-[1] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-[-4px]"
                  onClick={() => {
                    setSelected(i);
                    setFullscreen(true);
                  }}
                  aria-label={t("gallery.openImage").replace("{n}", String(i + 1))}
                />
                <Image
                  src={img}
                  alt={`${name} ${i + 1}`}
                  fill
                  priority={i === 0}
                  className="object-cover"
                  sizes="100vw"
                />
              </div>
            ))}
          </div>
          {count > 1 && (
            <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToMobile(i)}
                  aria-label={t("gallery.goToImage").replace("{n}", String(i + 1))}
                  aria-current={i === safeSelected ? "true" : undefined}
                  className="flex h-11 w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === safeSelected ? "w-[18px] bg-charcoal" : "w-1.5 bg-charcoal/35"}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {lightbox}
    </>
  );
}
