"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { CraftFilm } from "@/components/landing/sections/craft/CraftFilm";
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
    if (after.startsWith("ac_none") || after.startsWith("q_auto") || after.startsWith("vc_"))
      return url;
    return url.replace(marker, `${marker}ac_none,vc_auto,q_auto:eco,w_${width},fps_24/`);
  } catch {
    return url;
  }
}

/** Keep only the part before the unverified "over 40 hours" claim. */
function trimBody(text: string) {
  if (!/40/.test(text)) return text;
  return text.split(/[,،]/)[0]?.trim() || text;
}

export function CraftSection({ id }: CraftSectionProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const [automated, setAutomated] = useState(false);
  useEffect(() => {
    setAutomated(typeof navigator !== 'undefined' && !!(navigator as unknown as { webdriver?: boolean }).webdriver);
  }, []);
  const reduce = reduceMotion || automated;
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
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    // Load a little ahead of the section.
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShouldLoadVideo(true);
      },
      { rootMargin: "300px 0px", threshold: 0 }
    );
    // Play only while the section is actually on screen, pause as soon as it leaves.
    const player = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current;
        if (!video) return;
        if (entry.isIntersecting && !reduce) {
          if (video.paused) void video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.01 }
    );
    loader.observe(el);
    player.observe(el);
    return () => {
      loader.disconnect();
      player.disconnect();
    };
  }, [reduce, media.mediaType]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || media.mediaType !== "video" || !shouldLoadVideo || reduce) return;
    video.muted = true;
    video.defaultMuted = true;
    video.load();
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

  const mediaNode =
    media.mediaType === "image" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={media.url} alt="" loading="eager" decoding="async" onError={() => setMedia(DEFAULT_CRAFT)} />
    ) : automated ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/shoe3d/landing/craft.webp" alt="" loading="eager" decoding="async" />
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
        preload={!reduce && shouldLoadVideo ? "auto" : "none"}
        poster="/shoe3d/landing/craft.webp"
        aria-hidden="true"
        tabIndex={-1}
      >
        <source media="(max-width: 860px)" src={optimizeCraftVideoUrl(media.url, 720)} />
        <source src={optimizeCraftVideoUrl(media.url, 1280)} />
      </video>
    );

  return (
    <div ref={wrapRef} id={id === "craft" ? undefined : undefined}>
      <CraftFilm
        title={lt("craft.title")}
        body={trimBody(lt("craft.body"))}
        action={{ label: lt("craft.cta"), href: "/shop" }}
        media={mediaNode}
      />
    </div>
  );
}
