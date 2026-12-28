"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { apart } from "./engine/apart";
import "./home-shoes.css";

const PARTS = ["laces", "cap", "upper", "insole", "welt", "sole", "heel"] as const;
export type ExplodedPart = (typeof PARTS)[number];
type Pair = [number, number];
/** Measured from the renders. Do not edit by hand: left, top, width, height in % of the frame. */
const BOX: Record<ExplodedPart, [number, number, number, number]> = {
  laces: [41.964, 9.286, 15.536, 17.714],
  cap: [72.619, 47.429, 21.131, 17.286],
  upper: [16.488, 21.429, 62.917, 39.643],
  insole: [17.5, 45.857, 61.726, 22.357],
  welt: [15.655, 51.857, 65.417, 24.643],
  sole: [15.655, 58.643, 65.357, 25.5],
  heel: [15.774, 66.286, 21.31, 14.643],
};
/** How far each part travels from the closed shoe, and where its leader line lands, in picture pixels. */
const SIZE: Pair = [1680, 1400];
const SHIFT: Record<ExplodedPart, Pair> = {
  laces: [6.5, -587.1],
  cap: [234.7, -348.1],
  upper: [0.0, -397.4],
  insole: [0.0, -275.1],
  welt: [0.0, -198.7],
  sole: [0.0, -114.6],
  heel: [0.0, -30.6],
};
const TIP: Record<ExplodedPart, Pair> = {
  laces: [720, 255],
  cap: [1246, 825],
  upper: [294, 561],
  insole: [474, 733],
  welt: [612, 926],
  sole: [625, 1040],
  heel: [283, 1003],
};

export interface ExplodedStrings {
  title: string;
  alt: string;
  list: string;
  /** Shown while no part is chosen: heading, then sentence. */
  all: [string, string];
  parts: Record<ExplodedPart, { name: string; text: string }>;
}

/**
 * The derby comes apart on scroll, stops at each part, then closes again. Point at a part or choose it in the list.
 * Every part is its own path-traced picture. The section is pinned, so no parent may use `overflow: hidden`.
 */
export function ExplodedShoe({
  strings: s,
  action,
}: {
  strings: ExplodedStrings;
  action?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    const pick = (k: "name" | "text") => Object.fromEntries(PARTS.map((p) => [p, s.parts[p][k]]));
    const running = apart(root.current, {
      size: SIZE,
      shift: SHIFT,
      tip: TIP,
      order: [...PARTS],
      name: pick("name"),
      say: pick("text"),
      all: s.all,
    });
    return () => running.dispose();
  }, [s]);
  return (
    <section ref={root} className="mk" aria-labelledby="made-h">
      <div className="mk-pin" data-pinned>
        {/* Left to right on purpose: the picture does not mirror in Arabic. */}
        <div className="mk-frame" data-frame dir="ltr" role="img" aria-label={s.alt}>
          {/* eslint-disable @next/next/no-img-element */}
          <img
            className="full"
            data-shade0
            src="/shoe3d/apart/shadow0.webp"
            alt=""
            loading="lazy"
            style={{ opacity: 0 }}
          />
          <img
            className="full"
            data-shade1
            src="/shoe3d/apart/shadow1.webp"
            alt=""
            loading="lazy"
          />
          {[...PARTS].reverse().map((p) => (
            <img
              key={p}
              data-part={p}
              src={`/shoe3d/apart/${p}.webp`}
              alt=""
              loading="lazy"
              style={{
                left: `${BOX[p][0]}%`,
                top: `${BOX[p][1]}%`,
                width: `${BOX[p][2]}%`,
                height: `${BOX[p][3]}%`,
              }}
            />
          ))}
          <img
            className="full"
            data-closed
            src="/shoe3d/apart/closed.webp"
            alt=""
            loading="lazy"
            style={{ opacity: 0 }}
          />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
        <svg className="mk-lead" data-lead aria-hidden="true">
          <path fill="none" stroke="#7d6238" strokeWidth="1.5" strokeDasharray="8 5" />
          <circle r="4" fill="#f2ede6" stroke="#7d6238" strokeWidth="1.5" />
        </svg>
        <div className="mk-text">
          <h2 id="made-h" className="font-heading mk-title">
            {s.title}
          </h2>
          <div className="mk-list" role="group" aria-label={s.list}>
            {PARTS.map((p) => (
              <button key={p} type="button" data-row={p} aria-pressed="false">
                {s.parts[p].name}
              </button>
            ))}
          </div>
          <div className="mk-say">
            <h3 data-name>{s.all[0]}</h3>
            <p data-say>{s.all[1]}</p>
          </div>
          {action}
        </div>
      </div>
    </section>
  );
}
