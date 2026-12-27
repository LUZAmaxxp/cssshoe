"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useLandingText } from "@/lib/useLandingText";

interface CraftSectionProps {
  id?: string;
}

type CraftMedia = { url: string; mediaType: "image" | "video" };
const DEFAULT_CRAFT: CraftMedia = {
  url: "https://res.cloudinary.com/dzrsbjdma/video/upload/craft-video.mp4",
  mediaType: "video",
};

function optimizeCraftVideoUrl(url: string, width: 720 | 1280) {
  try {
    const marker = "/video/upload/";
    if (!url.includes("res.cloudinary.com/") || !url.includes(marker)) return url;
    const after = url.split(marker)[1] ?? "";
    // Don't double-apply if transforms already exist.
    if (after.startsWith("ac_none") || after.startsWith("q_auto") || after.startsWith("vc_")) return url;
    return url.replace(marker, `${marker}ac_none,vc_auto,q_auto:eco,w_${width},fps_24/`);
  } catch {
    return url;
  }
}

export function CraftSection({ id }: CraftSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion() ?? false;
  const lt = useLandingText();
  const [media, setMedia] = useState<CraftMedia>(DEFAULT_CRAFT);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { media?: Record<string, CraftMedia> };
        const craft = data.media?.["craft-poster"];
        if (!cancelled && craft?.url) setMedia(craft);
      } catch {
        // keep default
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShouldLoadVideo(true);
        const video = videoRef.current;
        if (!video) return;
        if (entry.isIntersecting && !reduce) {
          if (video.paused) void video.play().catch(() => {});
        } else {
          if (!video.paused) video.pause();
        }
      },
      { rootMargin: "300px 0px", threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce, media.mediaType]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || media.mediaType !== "video" || !shouldLoadVideo) return;
    // Mobile Safari can ignore autoplay unless muted is set as a property.
    video.muted = true;
    video.defaultMuted = true;
    video.load();
    if (reduce) return;
    const tryPlay = () => {
      void video.play().catch(() => {});
    };
    if (video.readyState >= 2) {
      tryPlay();
    } else {
      video.addEventListener("loadeddata", tryPlay, { once: true });
      video.addEventListener("canplay", tryPlay, { once: true });
    }
    return () => {
      video.removeEventListener("loadeddata", tryPlay);
      video.removeEventListener("canplay", tryPlay);
    };
  }, [shouldLoadVideo, media.mediaType, media.url, reduce]);

  return (
    <section
      id={id}
      ref={ref}
      className="relative min-h-[70vh] md:min-h-[80vh] flex items-center overflow-hidden"
    >
      {/* Ghost numeral watermark */}
      <span
        className="absolute top-4 right-8 lg:right-16 font-heading text-[90px] md:text-[120px] leading-none pointer-events-none select-none z-0"
        style={{ color: "rgba(242,237,230,0.05)" }}
      >
        03
      </span>

      {/* Background media */}
      {media.mediaType === "image" ? (
        <Image
          src={media.url}
          alt={lt("craft.title") || "Craftsmanship"}
          fill
          sizes="100vw"
          className="object-cover"
          onError={() => setMedia(DEFAULT_CRAFT)}
        />
      ) : (
        <video
          ref={videoRef}
          data-autoplay-managed="true"
          autoPlay={!reduce}
          loop
          muted
          playsInline
          controls={false}
          disablePictureInPicture
          preload={shouldLoadVideo ? "metadata" : "none"}
          poster={media.url.includes("res.cloudinary.com") && media.url.includes("/video/upload/") ? media.url.replace("/video/upload/", "/video/upload/so_0/f_auto,q_auto/").replace(/\.(mp4|webm)(\?.*)?$/i, ".jpg") : undefined}
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 h-full w-full object-cover pointer-events-none"
        >
          <source media="(max-width: 768px)" src={optimizeCraftVideoUrl(media.url, 720)} />
          <source src={optimizeCraftVideoUrl(media.url, 1280)} />
        </video>
      )}

      {/* Dark overlay for text legibility */}
      <div className="absolute inset-0 bg-charcoal/60" />

      {/* Text content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 md:px-16 lg:px-24">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={reduce || isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={reduce ? { duration: 0 } : { duration: 0.8, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
          className="max-w-md"
        >
          <h2 className="text-2xl md:text-4xl lg:text-5xl font-heading text-cream leading-[1.1] mb-4 md:mb-6">
            {lt("craft.title")}
          </h2>

          <p
            className="text-sm md:text-base leading-relaxed mb-6 md:mb-8"
            style={{ color: "rgba(242,237,230,0.55)" }}
          >
            {lt("craft.body")}
          </p>

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-cream/70 hover:text-brass transition-colors duration-300 group focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            {lt("craft.cta")}
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
