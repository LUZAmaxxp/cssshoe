'use client';

import { type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /**
   * 'media'  — the photo or video. Drifts slower than the page.
   * 'copy'   — the layer in front. Travels faster, so the two separate.
   */
  layer?: 'media' | 'copy';
  className?: string;
};

/**
 * Scroll-linked parallax, compositor only.
 *
 * The travel is pure CSS (`animation-timeline: view()`), so it costs no scroll
 * listener, no rAF and no re-render — and it is already off under reduced motion
 * through motion.css. Browsers without scroll-driven animations simply show the
 * media still, which is the correct degradation: nothing jumps, nothing is missing.
 *
 * The parent must be `position: relative; overflow: hidden`. The media inside
 * should be `position: absolute; inset: 0; object-fit: cover` — the 1.06 scale
 * in the keyframes covers the travel so no edge ever shows through.
 *
 *   <div className="relative h-[760px] overflow-hidden">
 *     <Parallax layer="media"><Image fill … /></Parallax>
 *     <Parallax layer="copy" className="absolute inset-0 flex items-center">…</Parallax>
 *   </div>
 */
export function Parallax({ children, layer = 'media', className }: Props) {
  const base = layer === 'media' ? 'lz-parallax' : 'lz-parallax-fast';
  return <div className={className ? `${base} ${className}` : base}>{children}</div>;
}
