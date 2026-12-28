"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { lampHero } from "./engine/lamp";
import "../../styles/film-grain.css";
import "./home-shoes.css";

const set = (folder: string, n: number) =>
  Array.from({ length: n }, (_, i) => `/shoe3d/${folder}/${String(i).padStart(2, "0")}.webp`);
const WIDE = {
  dark: "/shoe3d/lamp/dark.webp",
  lamp: set("lamp", 8),
  home: 5,
  turn: set("turn", 46),
  pos: [0.62, 0.5] as [number, number],
};
const PHONE = { dark: "/shoe3d/lamp-phone/dark.webp", lamp: set("lamp-phone", 4), home: 2 };

/**
 * The home hero. A lamp comes up and crosses the leather, then follows the pointer. Scrolling turns the pair.
 * The frames are path-traced pictures on a 2D canvas: no WebGL. `children` is the headline and buttons; they fade as the shoe turns.
 * The section is taller than the screen on purpose: its inside is `position: sticky`. No parent may use `overflow: hidden` (use `overflow-x: clip`).
 */
export function HeroShoe({
  alt,
  label,
  children,
  end,
}: {
  alt: string;
  label: string;
  children: ReactNode;
  end?: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    const running = lampHero(root.current, window.innerWidth > 760 ? WIDE : PHONE);
    return () => running.dispose();
  }, []);
  return (
    <section ref={root} className="hr" aria-label={label}>
      <div className="hr-pin" data-pinned>
        <div className="hr-shot" data-shot>
          <picture>
            <source media="(max-width: 760px)" srcSet="/shoe3d/hero-phone.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/shoe3d/hero.webp"
              alt={alt}
              fetchPriority="high"
              style={{ objectFit: "cover", objectPosition: "62% 50%" }}
            />
          </picture>
          <canvas aria-hidden="true" />
        </div>
        <div className="hr-dusk" data-dusk />
        <div className="hr-veil" data-veil />
        <div className="film-grain" aria-hidden="true" />
        <div className="hr-copy" data-copy>
          {children}
        </div>
        {end ? (
          <div className="hr-end" data-end>
            {end}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** One word or short group of the headline that rises into place. `at` is its delay in seconds: 0.9, 1.05, 1.2. */
export const Rise = ({ at, children }: { at: number; children: ReactNode }) => (
  <span className="ln">
    <span style={{ animationDelay: `${at}s` }}>{children}</span>
  </span>
);
