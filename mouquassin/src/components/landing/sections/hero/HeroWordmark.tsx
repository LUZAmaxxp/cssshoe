'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { TransitionLink } from '@/components/motion/TransitionLink';
import '../base.css';
import './hero.css';

const HERO_VIDEO_WIDE = "https://res.cloudinary.com/dzrsbjdma/video/upload/q_auto:best,f_auto,vc_auto/v1784844238/lyzane/hero-video.mp4";
const HERO_VIDEO_PHONE = "https://res.cloudinary.com/dzrsbjdma/video/upload/q_auto:best,f_auto,vc_auto/v1784844238/lyzane/hero-video.mp4";

export interface HeroWordmarkProps {
  /** Spoken name of the section, and the text of the h1. */
  label: string;
  alt: string;
  cta: { label: string; href: string };
  /** Short cue under the call to action. Decorative, so it stays out of the accessibility tree. */
  scrollLabel?: string;
  /** The real wordmark: an <img> with alt="". Left out, LYZANE is set in Tenor Sans. */
  wordmark?: ReactNode;
  /** Seconds to wait for an intro overlay before the lamp comes up. */
  delay?: number;
}

/**
 * Hero section with an autoplay looping video instead of a 3D scene.
 * The wordmark sits on "the wall behind the shoes", the CTA and scroll cue
 * remain interactive. The lamp interaction is omitted (video is passive).
 * Pinned with position: sticky, so no parent may have overflow hidden/auto or a transform.
 */
export function HeroWordmark({ label, alt, cta, scrollLabel = 'Scroll', wordmark, delay = 0 }: HeroWordmarkProps) {
  const root = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!root.current) return;
    // Video is passive — no lamp init needed
  }, []);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => setReady(true), reduced ? 0 : 900);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tryPlay = () => { void v.play().catch(() => {}); };
    tryPlay();
    v.addEventListener('canplay', tryPlay, { once: true });
    return () => v.removeEventListener('canplay', tryPlay);
  }, []);
  return (
    <section ref={root} className="lzh" aria-label={label} style={{ '--lzh-delay': `${delay}s` } as CSSProperties}>
      <div className="lzh-pin" data-pinned>
        <div className="lzh-shot" data-shot>
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            controls={false}
            disablePictureInPicture
            preload="auto"
            className="h-full w-full object-cover object-[center_70%]"
            poster="https://res.cloudinary.com/dzrsbjdma/video/upload/so_0,q_auto,f_jpg/v1784844238/lyzane/hero-video.jpg"
          >
            <source src={HERO_VIDEO_WIDE} type="video/mp4" />
          </video>
        </div>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute', inset: 0, zIndex: 6,
            background: '#0d0c0a',
            transform: ready ? 'translateY(-100%)' : 'translateY(0)',
            transition: 'transform 700ms cubic-bezier(0.76, 0, 0.24, 1)',
            pointerEvents: ready ? 'none' : 'auto',
          }}
        >
          <img src="/images/intro.PNG" alt="" className="lzh-intro-img lzh-intro-img--desktop" style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover' }} />
          <div className="lzh-intro-img lzh-intro-img--desktop" style={{ position:'absolute', inset:0, background:'linear-gradient(to bottom, rgba(13,12,10,0.18) 0%, rgba(13,12,10,0.35) 100%)' }} />
          <div className="lzh-intro-img lzh-intro-img--mobile" style={{ position:'absolute', inset:0, display:'none', alignItems:'center', justifyContent:'center', flexDirection:'column', background:'#0d0c0a' }}>
            <img src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804013/lyzane/logo1v1.png" alt="" style={{ width:64, height:64, marginBottom:16 }} />
            <img src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png" alt="" style={{ width:192, height:'auto' }} />
          </div>
        </div>
        <h1 className="lzh-sr">{label}</h1>
        <div className="lzh-word" data-word dir="ltr" aria-hidden="true">{wordmark ?? <span>LYZANE</span>}</div>
        <canvas className="lzh-front" data-front aria-hidden="true" />
        <div className="lzh-veil" data-veil />
        <div className="lz-grain" aria-hidden="true" />
        <div className="lzh-cta" data-copy>
          <MagneticButton className="pointer-events-auto">
            <TransitionLink
              href={cta.href}
              className="lzh-up inline-flex items-center gap-2 px-6 py-3 border border-brass text-brass text-[11px] tracking-[0.2em] uppercase hover:bg-brass hover:text-charcoal transition-colors duration-300 group focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            >
              {cta.label}
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </TransitionLink>
          </MagneticButton>
        </div>
        <div className="lzh-scroll" aria-hidden="true">
          <span className="lzh-scroll-label">{scrollLabel}</span>
          <span className="lzh-scroll-line" />
        </div>
      </div>
    </section>
  );
}
