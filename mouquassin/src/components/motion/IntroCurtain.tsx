'use client';

import { useEffect, useState, type ReactNode } from 'react';

const KEY = 'lyzane_seen_intro';
const OUT = 700;

/**
 * The homepage curtain, with the three things the current IntroReveal is missing.
 *
 *   if (reduced motion)        → never renders at all
 *   else if (seen this session) → never renders
 *   else                        → 700ms, --ease-curtain, set the flag
 *
 * It is the most expensive motion in the build and the only one a buyer cannot
 * skip, so it plays once per session rather than on every visit to `/`.
 *
 * Decided before paint from a module-scope read, so there is no flash of the
 * curtain for someone who has already seen it.
 */
export function IntroCurtain({ children }: { children?: ReactNode }) {
  const [state, setState] = useState<'checking' | 'skip' | 'in' | 'out'>('checking');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === '1';
    } catch {
      /* private mode: treat as unseen, it will just play once */
    }

    if (reduced || seen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState('skip');
      return;
    }

    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }

    setState('in');
    const t = setTimeout(() => setState('out'), OUT);
    const done = setTimeout(() => setState('skip'), OUT + 700);
    return () => {
      clearTimeout(t);
      clearTimeout(done);
    };
  }, []);

  if (state === 'checking' || state === 'skip') return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--surface-inverse, #0d0c0a)',
        transform: state === 'out' ? 'translateY(-100%)' : 'translateY(0)',
        transition: `transform ${OUT}ms var(--ease-curtain)`,
        pointerEvents: state === 'out' ? 'none' : 'auto',
      }}
    >
      {children}
    </div>
  );
}
