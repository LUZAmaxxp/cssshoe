'use client';

import { useEffect, useRef, useState } from 'react';
import { MS } from '../lib/motion';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * The bag badge pops 1.4 → 1 when the count changes — and never on first paint.
 *
 *   const pop = useCountPop(itemCount);
 *   <span className={`badge ${pop}`}>{itemCount}</span>
 *
 * Skipping the first run matters: the cart is restored from localStorage, so
 * without the guard every page load starts with a badge bouncing at a buyer who
 * did nothing. Under reduced motion the number changes and nothing moves.
 */
export function useCountPop(count: number): string {
  const [popping, setPopping] = useState(false);
  const previous = useRef<number | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    // First observed value is hydration, not a change.
    if (previous.current === null) {
      previous.current = count;
      return;
    }
    if (previous.current === count) return;
    previous.current = count;
    if (reduced) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPopping(true);
    const t = setTimeout(() => setPopping(false), MS.feedback + 60);
    return () => clearTimeout(t);
  }, [count, reduced]);

  return popping ? 'lz-pop' : '';
}
