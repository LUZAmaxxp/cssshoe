'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { apart } from '../engine/apart';
import { LandingLink } from '../link';
import '../base.css';
import './parts.css';

const PARTS = ["laces", "cap", "upper", "insole", "welt", "sole", "heel"] as const;
export type PartId = (typeof PARTS)[number];
type Pair = [number, number];
/** Measured from the renders. Do not edit by hand: left, top, width, height in % of the frame. */
const BOX: Record<PartId, [number, number, number, number]> = {"laces": [41.964, 9.286, 15.536, 17.714], "cap": [72.619, 47.429, 21.131, 17.286], "upper": [16.488, 21.429, 62.917, 39.643], "insole": [17.5, 45.857, 61.726, 22.357], "welt": [15.655, 51.857, 65.417, 24.643], "sole": [15.655, 58.643, 65.357, 25.5], "heel": [15.774, 66.286, 21.31, 14.643]};
/** How far each part travels from the closed shoe, and where its leader line lands, in picture pixels. */
const SIZE: Pair = [1680, 1400];
const SHIFT: Record<PartId, Pair> = {"laces": [6.5, -587.1], "cap": [234.7, -348.1], "upper": [0.0, -397.4], "insole": [0.0, -275.1], "welt": [0.0, -198.7], "sole": [0.0, -114.6], "heel": [0.0, -30.6]};
const TIP: Record<PartId, Pair> = {"laces": [720, 255], "cap": [1246, 825], "upper": [294, 561], "insole": [474, 733], "welt": [612, 926], "sole": [625, 1040], "heel": [283, 1003]};

export interface SevenPartsStrings {
  title: string; alt: string; list: string;
  /** Shown while no part is chosen. */
  hint: string;
  action: string;
  parts: Record<PartId, { name: string; text: string }>;
}

/**
 * The derby opens on scroll, stops at each part, then closes. The name of the part fills the screen behind the shoe.
 * Render it with key={locale}: the engine writes the part names itself.
 * Pinned with position: sticky, so no parent may have overflow hidden/auto or a transform.
 */
export function SevenParts({ strings: s, href }: { strings: SevenPartsStrings; href: string }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    const inScroll = !!root.current.closest('[data-scroll-stage]');
    const pick = (k: 'name' | 'text') => Object.fromEntries(PARTS.map((p) => [p, s.parts[p][k]]));
    const opts: any = { size: SIZE, shift: SHIFT, tip: TIP, order: [...PARTS], name: pick('name'), say: pick('text'), all: ['', s.hint] };
    if (inScroll) { opts.external = true; opts.getP = () => 0; }
    const running: any = apart(root.current, opts);
    if (inScroll) {
      (root.current as any).__hsApart = running;
      const wrap = root.current.closest('[data-hs-section]') as any;
      if (wrap) wrap.__hsApart = running;
    }
    return () => { try { running.dispose(); } catch {} const r = root.current as any; if (inScroll && r) { delete r.__hsApart; const wrap = r.closest?.('[data-hs-section]') as any; if (wrap) delete wrap.__hsApart; } };
  }, [s]);
  const at = '/shoe3d/landing/parts';
  // The big word is sized so the longest part name in this language still fits.
  const longest = Math.max(7, ...PARTS.map((p) => s.parts[p].name.length));
  return (
    <section ref={root} id="made" className="lzp" aria-labelledby="lzp-h">
      <div className="lzp-pin" data-pinned>
        <div className="lzp-word" style={{ '--n': longest } as CSSProperties}><h3 data-name /></div>
        {/* Left to right on purpose: the picture does not mirror in Arabic. */}
        <div className="lzp-frame" data-frame dir="ltr" role="img" aria-label={s.alt}>
          {/* eslint-disable @next/next/no-img-element */}
          <img className="lzp-full" data-shade0 src={`${at}/shadow0.webp`} alt="" loading="lazy" style={{ opacity: 0 }} />
          <img className="lzp-full" data-shade1 src={`${at}/shadow1.webp`} alt="" loading="lazy" />
          {[...PARTS].reverse().map((p) => (
            <img key={p} data-part={p} src={`${at}/${p}.webp`} alt="" loading="lazy" style={{ left: `${BOX[p][0]}%`, top: `${BOX[p][1]}%`, width: `${BOX[p][2]}%`, height: `${BOX[p][3]}%` }} />
          ))}
          <img className="lzp-full" data-closed src={`${at}/closed.webp`} alt="" loading="lazy" style={{ opacity: 0 }} />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
        <div className="lzp-text">
          <h2 id="lzp-h" className="lz-h2">{s.title}</h2>
          <div className="lzp-list" role="group" aria-label={s.list}>
            {PARTS.map((p) => <button key={p} type="button" data-row={p} aria-label={s.parts[p].name} aria-pressed="false">{s.parts[p].name}</button>)}
          </div>
          <div className="lzp-say"><p data-say aria-live="polite">{s.hint}</p><LandingLink className="lz-tl" href={href}>{s.action}</LandingLink></div>
        </div>
      </div>
    </section>
  );
}
