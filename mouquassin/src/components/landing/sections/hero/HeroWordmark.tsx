'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { lampHero } from '../engine/lamp';
import { LandingLink } from '../link';
import '../base.css';
import './hero.css';

const at = '/shoe3d/landing/hero';
const set = (folder: string, n: number) => Array.from({ length: n }, (_, i) => `${at}/${folder}/${String(i).padStart(2, '0')}.webp`);
const WIDE = { dark: `${at}/lamp/dark.webp`, lamp: set('lamp', 8), home: 5, turn: set('turn', 46), cut: `${at}/cut.webp`, pos: [0.5, 0] as [number, number] };
const PHONE = { dark: `${at}/lamp-phone/dark.webp`, lamp: set('lamp-phone', 4), home: 2, cut: `${at}/cut-phone.webp`, pos: [0.5, 0] as [number, number] };

export interface HeroWordmarkProps {
  /** Spoken name of the section, and the text of the h1. */
  label: string;
  alt: string;
  cta: { label: string; href: string };
  /** The real wordmark: an <img> with alt="". Left out, LYZANE is set in Tenor Sans. */
  wordmark?: ReactNode;
  /** Seconds to wait for an intro overlay before the lamp comes up. */
  delay?: number;
}

/**
 * The wordmark stands on the wall, behind the shoes. A lamp comes up, then follows the pointer. Scrolling turns the pair.
 * Pinned with position: sticky, so no parent may have overflow hidden/auto or a transform.
 */
export function HeroWordmark({ label, alt, cta, wordmark, delay = 0 }: HeroWordmarkProps) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    const inScroll = !!root.current.closest('[data-scroll-stage]');
    const opts: any = { ...(window.innerWidth > 860 ? WIDE : PHONE), delay };
    if (inScroll) { opts.external = true; opts.getP = () => 0; }
    const running: any = lampHero(root.current, opts);
    if (inScroll) {
      (root.current as any).__hsLamp = running;
      const wrap = root.current.closest('[data-hs-section]') as any;
      if (wrap) wrap.__hsLamp = running;
    }
    return () => { try { running.dispose(); } catch {} const r = root.current as any; if (inScroll && r) { delete r.__hsLamp; const wrap = r.closest?.('[data-hs-section]') as any; if (wrap) delete wrap.__hsLamp; } };
  }, [delay]);
  return (
    <section ref={root} className="lzh" aria-label={label} style={{ '--lzh-delay': `${delay}s` } as CSSProperties}>
      <div className="lzh-pin" data-pinned>
        <div className="lzh-shot" data-shot>
          <picture>
            <source media="(max-width: 860px)" srcSet={`${at}/phone.webp`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${at}/wide.webp`} alt={alt} fetchPriority="high" style={{ objectFit: 'cover', objectPosition: '50% 0%', maxWidth: 'none' }} />
          </picture>
          <canvas aria-hidden="true" />
        </div>
        <div className="lzh-dusk" data-dusk />
        <h1 className="lzh-sr">{label}</h1>
        <div className="lzh-word" data-word dir="ltr" aria-hidden="true">{wordmark ?? <span>LYZANE</span>}</div>
        <canvas className="lzh-front" data-front aria-hidden="true" />
        <div className="lzh-veil" data-veil />
        <div className="lz-grain" aria-hidden="true" />
        <div className="lzh-cta" data-copy><LandingLink className="lz-b lzh-up" href={cta.href}>{cta.label}</LandingLink></div>
      </div>
    </section>
  );
}
