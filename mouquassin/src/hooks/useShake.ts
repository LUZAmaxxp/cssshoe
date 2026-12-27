'use client';

import { useCallback, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * One shake, 6px, 300ms, and stop. For the size grid when nothing is selected.
 *
 * Under reduced motion it does not move: the caller still gets `fire()` resolving,
 * so the error border, the message and the focus move all still happen.
 *
 *   const { ref, className, fire } = useShake<HTMLDivElement>();
 *   <div ref={ref} className={className}> … size tiles … </div>
 *   if (!size) { fire(); setError(true); }
 */
export function useShake<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shaking, setShaking] = useState(false);
  const reduced = usePrefersReducedMotion();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fire = useCallback(
    (opts?: { scrollIntoView?: boolean; focus?: boolean }) => {
      const node = ref.current;
      if (opts?.scrollIntoView && node) {
        node.scrollIntoView({
          block: 'nearest',
          behavior: reduced ? 'auto' : 'smooth',
        });
      }
      if (opts?.focus && node) {
        const first = node.querySelector<HTMLElement>('button:not([disabled]), [tabindex]');
        first?.focus();
      }
      if (reduced) return;
      if (timer.current) clearTimeout(timer.current);
      setShaking(true);
      timer.current = setTimeout(() => setShaking(false), 320);
    },
    [reduced]
  );

  return { ref, shaking, className: shaking ? 'lz-shake' : '', fire };
}
