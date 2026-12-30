'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { film } from '../engine/film';
import { LandingLink } from '../link';
import '../base.css';
import './craft-film.css';

export interface CraftFilmProps {
  title: string; body: string;
  action: { label: string; href: string };
  /** One element: the site's own lazy <video>, or an <img>. It fills the section. Left out, a still picture is shown. */
  media?: ReactNode;
}

/** The film starts as a framed picture and opens to full width while it scrolls in. */
export function CraftFilm({ title, body, action, media }: CraftFilmProps) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current) return;
    // Home page scroll engine owns the motion.
    if (root.current.closest("[data-scroll-stage]")) return;
    const running = film(root.current);
    return () => running.dispose();
  }, []);
  return (
    <section ref={root} id="craft" className="lzf" aria-labelledby="lzf-h">
      <div className="lzf-m" data-film>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {media ?? <img src="/shoe3d/landing/craft.webp" alt="" loading="eager" decoding="async" />}
        <div className="lzf-v" />
      </div>
      <div className="lz-w lzf-t">
        <h2 id="lzf-h" className="lz-big" style={{ maxWidth: '7em' }}>{title}</h2>
        <p>{body}</p>
        <LandingLink className="lz-tl lz-tl--light" href={action.href}>{action.label}</LandingLink>
      </div>
    </section>
  );
}
