'use client';

import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * One ring, lerped at 0.14 a frame, that reads whatever it is over.
 *
 * Mount once in the layout (storefront only — not /admin):
 *   <Cursor />
 *
 * Then label the fields it should react to:
 *   <div data-cursor="View">   … product photo …
 *   <div data-cursor="Drag">   … the arrivals rail …
 *   <a   data-cursor="">       … a link: ring stays small, no label …
 *
 * It never runs on a touch or coarse pointer, and never under reduced motion,
 * so the native cursor is always there for anyone who needs it. Text, inputs
 * and anything without data-cursor keep the system pointer.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const node = ref.current;
    if (!node) return;

    let x = -200;
    let y = -200;
    let tx = -200;
    let ty = -200;
    let raf = 0;
    let label: string | null = null;

    const frame = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      node.dataset.on = 'true';

      const field = (e.target as Element | null)?.closest?.('[data-cursor]');
      const next = field ? field.getAttribute('data-cursor') : null;
      if (next !== label) {
        label = next;
        node.dataset.label = next ?? '';
        node.textContent = next ?? '';
      }
    };

    const onLeave = () => {
      node.dataset.on = 'false';
    };

    raf = requestAnimationFrame(frame);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [reduced]);

  if (reduced) return null;

  return <div ref={ref} className="lz-cursor" data-on="false" data-label="" aria-hidden="true" />;
}
