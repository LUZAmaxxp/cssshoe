/**
 * Lyzane motion tokens.
 * Backward-compatible: keeps old exports (EASE tuple, durations, STAGGER) while
 * adding the named motion-layer exports used by the motion bundle.
 */

const standard = [0.25, 0.1, 0.25, 1] as const;
const entrance = [0.22, 1, 0.36, 1] as const;
const exit = [0.4, 0, 1, 1] as const;
const curtain = [0.76, 0, 0.24, 1] as const;

/** Legacy tuple export (existing code uses `ease: EASE`). Also carries named curves. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const EASE: any = Object.assign([...standard], {
  standard,
  entrance,
  exit,
  curtain,
});

/** Legacy durations export (existing code). */
export const durations = {
  feedback: 0.25,
  hover: 0.35,
  reveal: 0.9,
  progress: 0.6,
  draw: 0.7,
  fly: 0.6,
} as const;

export const DUR = {
  instant: 0.12,
  feedback: 0.24,
  move: 0.36,
  reveal: 0.6,
  media: 0.9,
  curtain: 1.2,
} as const;

/** Milliseconds, for setTimeout and Web Animations. */
export const MS = {
  instant: 120,
  feedback: 240,
  move: 360,
  reveal: 600,
  media: 900,
  curtain: 1200,
} as const;

/** Stagger within a group, capped at four items. */
export const STAGGER = 0.1;
export const STAGGER_CAP = 4;

/** Springs are for things a finger throws. Everything else is a duration. */
export const drawerSpring = { type: "spring" as const, damping: 30, stiffness: 300 };
export const tiltSpring = { stiffness: 150, damping: 20, mass: 0.5 } as const;

/** Exit is 60% of entrance. */
export const exitOf = (seconds: number) => Number((seconds * 0.6).toFixed(3));

/* ---------------------------------------------------------------- */
/* Shared motion/react variants                                      */
/* ---------------------------------------------------------------- */

export const revealVariants = {
  hidden: { opacity: 0, y: 32 },
  shown: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: DUR.reveal,
      ease: EASE.entrance,
      delay: Math.min(i, STAGGER_CAP - 1) * 0.08,
    },
  }),
} as const;

export const sheetVariants = {
  hidden: { y: "100%" },
  shown: { y: 0, transition: drawerSpring },
  gone: { y: "100%", transition: { duration: exitOf(DUR.move), ease: EASE.exit } },
} as const;

export const scrimVariants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: DUR.feedback, ease: EASE.standard } },
  gone: { opacity: 0, transition: { duration: exitOf(DUR.feedback), ease: EASE.exit } },
} as const;

/** True when the OS asks for reduced motion. Safe during SSR. */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
