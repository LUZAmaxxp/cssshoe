'use client';

import { type ReactNode } from 'react';
import { m } from 'motion/react';
import { revealVariants, EASE, durations } from '../../lib/motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

type Props = {
  children: ReactNode;
  /** Position in its group, for stagger. */
  index?: number;
  /** Legacy delay (seconds). */
  delay?: number;
  className?: string;
  /** How far into the viewport before it plays. */
  margin?: string;
};

export function Reveal({ children, index = 0, delay, className, margin = '-80px' }: Props) {
  const reduced = usePrefersReducedMotion();

  if (delay !== undefined) {
    if (reduced) return <div className={className}>{children}</div>;
    return (
      <m.div
        className={className}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin }}
        transition={{ duration: durations.reveal, ease: EASE, delay }}
      >
        {children}
      </m.div>
    );
  }

  if (reduced) return <div className={className}>{children}</div>;

  return (
    <m.div
      className={className}
      custom={index}
      variants={revealVariants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin }}
    >
      {children}
    </m.div>
  );
}
