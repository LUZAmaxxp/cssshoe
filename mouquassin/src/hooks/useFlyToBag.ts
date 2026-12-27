'use client';

import { useCallback } from 'react';
import { MS } from '../lib/motion';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * The photo travels from the product to the bag badge. 600ms, --ease-entrance.
 *
 * This is the one animation that earns 600ms, because it answers "where did
 * this come from": the clone starts on the image you clicked and lands on the
 * badge that just changed.
 *
 *   const flyToBag = useFlyToBag();
 *   const onAdd = () => {
 *     addItem(item);                       // state first — never wait on motion
 *     flyToBag(imageRef.current);
 *   };
 *
 * The bag button needs `data-cart-target` (the mobile one too — whichever is
 * visible wins). Under reduced motion nothing flies; the badge count updates
 * and that is the whole feedback.
 */
export function useFlyToBag() {
  const reduced = usePrefersReducedMotion();

  return useCallback(
    (source: HTMLElement | null) => {
      if (reduced || !source) return;
      if (typeof document === 'undefined' || !('animate' in Element.prototype)) return;

      const targets = Array.from(
        document.querySelectorAll<HTMLElement>('[data-cart-target]')
      ).filter((el) => el.offsetParent !== null);
      const target = targets[0];
      if (!target) return;

      const from = source.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      if (!from.width || !to.width) return;

      const clone = source.cloneNode(true) as HTMLElement;
      clone.style.cssText = `
        position: fixed;
        left: ${from.left}px;
        top: ${from.top}px;
        width: ${from.width}px;
        height: ${from.height}px;
        margin: 0;
        object-fit: cover;
        border-radius: 0;
        pointer-events: none;
        z-index: 95;
      `;
      clone.setAttribute('aria-hidden', 'true');
      document.body.appendChild(clone);

      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const scale = Math.max(to.width / from.width, 0.08);

      const anim = clone.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          {
            transform: `translate3d(${dx * 0.55}px, ${dy * 0.35}px, 0) scale(${(1 + scale) / 2})`,
            opacity: 0.9,
            offset: 0.55,
          },
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`,
            opacity: 0,
          },
        ],
        {
          duration: MS.reveal,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );

      anim.finished.catch(() => {}).finally(() => clone.remove());
    },
    [reduced]
  );
}
