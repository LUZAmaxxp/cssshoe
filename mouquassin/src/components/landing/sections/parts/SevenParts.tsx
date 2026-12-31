'use client';

import { LandingLink } from '../link';
import '../base.css';
import './parts.css';

const PARTS = ['laces', 'cap', 'upper', 'insole', 'welt', 'sole', 'heel'] as const;
export type PartId = (typeof PARTS)[number];
/** Measured from the renders. Do not edit by hand: left, top, width, height in % of the frame. */
const BOX: Record<PartId, [number, number, number, number]> = { laces: [41.964, 9.286, 15.536, 17.714], cap: [72.619, 47.429, 21.131, 17.286], upper: [16.488, 21.429, 62.917, 39.643], insole: [17.5, 45.857, 61.726, 22.357], welt: [15.655, 51.857, 65.417, 24.643], sole: [15.655, 58.643, 65.357, 25.5], heel: [15.774, 66.286, 21.31, 14.643] };
export interface SevenPartsStrings {
  title: string; alt: string; list: string;
  /** Shown while no part is chosen. */
  hint: string;
  action: string;
  scroll?: string;
  parts: Record<PartId, { name: string; text: string }>;
}

/**
 * The derby opens on scroll, stops at each part, then closes. engine/home-scroll.js does all of it.
 * It writes: .lzp-word h3 (name), .lzp-say p (sentence), aria-pressed and --p on the seven buttons, and the pictures in .lzp-frame.
 * Render it with key={locale}. Do not put text of your own in the h3.
 */
export function SevenParts({ strings: s, href }: { strings: SevenPartsStrings; href: string }) {
  const at = '/shoe3d/landing/parts';
  return (
    <section id="seven-parts" className="lzp" aria-labelledby="lzp-h">
      <div className="lzp-pin">
        {/* Left to right on purpose: the picture does not mirror in Arabic. */}
        <div className="lzp-frame" dir="ltr" role="img" aria-label={s.alt}>
          {/* eslint-disable @next/next/no-img-element */}
          <img className="lzp-full" data-s0 src={`${at}/shadow0.webp`} alt="" />
          <img className="lzp-full" data-s1 src={`${at}/shadow1.webp`} alt="" />
          {[...PARTS].reverse().map((p) => (
            <img key={p} data-part={p} src={`${at}/${p}.webp`} alt="" style={{ left: `${BOX[p][0]}%`, top: `${BOX[p][1]}%`, width: `${BOX[p][2]}%`, height: `${BOX[p][3]}%` }} />
          ))}
          <img className="lzp-full" data-closed src={`${at}/closed.webp`} alt="" />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
        <div className="lzp-text">
          <h2 id="lzp-h" className="lz-h2">{s.title}</h2>
          <div className="lzp-list" role="group" aria-label={s.list}>
            {PARTS.map((p) => <button key={p} type="button" data-row={p} aria-label={s.parts[p].name} aria-pressed="false"><span>{s.parts[p].name}</span></button>)}
          </div>
          <div className="lzp-now">
            <div className="lzp-word" aria-hidden="true"><h3 /></div>
            <div className="lzp-say"><p>{s.hint}</p></div>
            <LandingLink className="lz-tl" href={href}>{s.action}</LandingLink>
          </div>
          {s.scroll && <p className="lzp-scroll" aria-hidden="true"><span>{s.scroll}</span><span className="lzp-scroll-line" /></p>}
        </div>
      </div>
    </section>
  );
}
