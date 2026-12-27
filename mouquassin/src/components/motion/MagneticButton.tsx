'use client';

import { useRef, type ReactNode, type PointerEvent } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MS } from '../../lib/motion';

type Props = {
  children: ReactNode;
  className?: string;
  /** Most it will travel toward the pointer, in px. Keep it small. */
  strength?: number;
};

/**
 * A control that leans toward the pointer and springs back.
 *
 * Wrap the control itself, not a container — the element must stay inside its
 * own hit area, so `strength` is deliberately small. 6px reads as attention;
 * 20px reads as a bug and makes the target harder to hit.
 *
 *   <MagneticButton>
 *     <Link className="btn" href="/shop">Explore collection</Link>
 *   </MagneticButton>
 *
 * Renders a plain span, so the button or link inside keeps its own semantics,
 * focus ring and keyboard behaviour. Off under reduced motion and for any
 * pointer that is not a mouse, where it would cost a listener and do nothing.
 */
export function MagneticButton({ children, className, strength = 6 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const node = ref.current;
    if (!node) return;
    const r = node.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    node.style.transform = `translate3d(${dx * strength}px, ${dy * strength}px, 0)`;
  };

  const reset = () => {
    const node = ref.current;
    if (node) node.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <span
      ref={ref}
      className={className}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onBlur={reset}
      style={{
        display: 'inline-block',
        transition: `transform ${MS.feedback}ms var(--ease-entrance)`,
        willChange: 'transform',
      }}
    >
      {children}
    </span>
  );
}
