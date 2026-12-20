import type { Transition } from "framer-motion";
import type { CSSProperties } from "react";

/**
 * Shared motion tokens for the admin shell.
 *
 * Everything here animates `opacity` / `transform` only (plus the layout
 * projection used by `layoutId`), so frames stay on the compositor and never
 * trigger style or layout recalculation — that is what keeps motion at a
 * steady frame rate instead of dipping whenever the page gets busy.
 *
 * The tokens are named after the animation principles they encode:
 *
 * | Principle            | Where it lives                                      |
 * |----------------------|-----------------------------------------------------|
 * | Slow in / slow out   | `EASE_OUT`, `EASE_IN`, `EASE_IN_OUT`                |
 * | Anticipation         | `pressSquash` (compress before the release)         |
 * | Squash & stretch     | `pressSquash` + `pressSpring` (overshoot on release)|
 * | Rubber banding       | `pillSpring`, `drawerSpring` (under-damped settle)  |
 * | Follow through       | `arcRise` keyframes overshoot then settle           |
 * | Arcs                 | `arcRise` — the path curves, it is not a straight line |
 * | Exaggeration         | `POP_SCALE`, `BADGE_BOUNCE`, arc offsets             |
 * | Staggering           | `staggerDelay` / `staggerStyle`                     |
 * | Origin awareness     | `ORIGIN_*` transform-origin tokens                  |
 */

/* ── Slow in / slow out ─────────────────────────────────────────────────── */

/** Signature cubic-bezier used across Lyzane (fast out, long settle). */
export const EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

/** Entrances: starts quick, decelerates into place. */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Exits: leaves slowly then accelerates away. */
export const EASE_IN: [number, number, number, number] = [0.7, 0, 0.84, 1];

/** Travel between two points (pill slide, drawer): symmetric ease. */
export const EASE_IN_OUT: [number, number, number, number] = [0.45, 0, 0.55, 1];

/* ── Springs: rubber banding / bounce ───────────────────────────────────── */

/**
 * Sliding nav pill. Damping is deliberately *below* critical so the pill
 * stretches past its target and snaps back — the rubber-band feel.
 */
export const pillSpring: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 36,
  mass: 0.7,
};

/** Spring used by small pop-ins (unread badge): visible bounce. */
export const popSpring: Transition = {
  type: "spring",
  stiffness: 600,
  damping: 26,
  mass: 0.6,
};

/** Drawer / panel: travels and rubber-bands against its edge. */
export const drawerSpring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 30,
  mass: 0.8,
};

/** Release after a press: stretches once, then settles (follow through). */
export const pressSpring: Transition = {
  type: "spring",
  stiffness: 700,
  damping: 16,
  mass: 0.5,
};

/* ── Anticipation + squash & stretch ────────────────────────────────────── */

/**
 * Volume-preserving press: the control widens and flattens as it is pushed,
 * then springs back past 1.0 on release. Pair with `pressSpring`.
 */
export const pressSquash = { scaleX: 1.05, scaleY: 0.94 } as const;

/** Exaggerated scale used when a number or badge pops into view. */
export const POP_SCALE = [0.9, 1.06, 1] as const;

/** Badge bounce: stretches well past its resting size, then settles. */
export const BADGE_BOUNCE = [0.3, 1.2, 0.94, 1] as const;

/* ── Origin awareness ───────────────────────────────────────────────────── */

/** Menus grow from the edge they are anchored to. */
export const ORIGIN_TOP_END = "top end" as const;
/** Drawers fall from the top edge they are attached to. */
export const ORIGIN_TOP = "top center" as const;
/** Numbers pop out of their baseline, not from the middle of the box. */
export const ORIGIN_BOTTOM_LEFT = "left bottom" as const;
/** Toasts spring out of the bottom edge of the screen. */
export const ORIGIN_BOTTOM = "bottom center" as const;

/* ── Page-level motion ──────────────────────────────────────────────────── */

/** Page-level cross-fade used by `template.tsx` on every route change. */
export const pageTransition: Transition = {
  duration: 0.4,
  ease: EASE,
};

/* ── Arcs + follow through ──────────────────────────────────────────────── */

/**
 * Entrance that travels along an **arc** instead of a straight line and
 * overshoots its resting point before settling — the tail of the movement is
 * the follow-through.
 *
 * `x` and `y` are keyframed independently, which is what bends the path.
 */
export function arcRise(delay = 0, duration = 0.55): {
  initial: { opacity: number; x: number; y: number };
  animate: { opacity: number; x: number[]; y: number[] };
  transition: Transition;
} {
  return {
    initial: { opacity: 0, x: -12, y: 16 },
    animate: { opacity: 1, x: [-12, 6, 0], y: [16, -4, 0] },
    transition: { duration, delay, ease: EASE, times: [0, 0.65, 1] },
  };
}

/**
 * Entrance for a block of content that fades and settles upward.
 * Straight-line counterpart of `arcRise` — use for dense blocks.
 */
export function fadeUp(delay = 0, duration = 0.5): {
  initial: { opacity: number; y: number };
  animate: { opacity: number; y: number };
  transition: Transition;
} {
  return {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration, ease: EASE_OUT, delay },
  };
}

/**
 * A value popping in with exaggeration: scales past its resting size and
 * settles. Pair with `ORIGIN_BOTTOM_LEFT` so it grows out of its baseline.
 */
export function popIn(delay = 0): {
  initial: { opacity: number; scale: number };
  animate: { opacity: number; scale: number[] };
  transition: Transition;
} {
  return {
    initial: { opacity: 0, scale: 0.9 },
    animate: { opacity: 1, scale: [...POP_SCALE] },
    transition: { duration: 0.5, delay, ease: EASE, times: [0, 0.6, 1] },
  };
}

/* ── Staggering ─────────────────────────────────────────────────────────── */

/**
 * Inline style for the `.admin-rise` CSS stagger. Caps the delay so long
 * lists don't take seconds to finish appearing.
 */
export function staggerDelay(
  index: number,
  stepMs = 45,
  cap = 12
): CSSProperties {
  return { animationDelay: `${Math.min(index, cap) * stepMs}ms` };
}

/** Same as `staggerDelay`, but for the arc/pop keyframe classes. */
export function staggerStyle(
  index: number,
  stepMs = 45,
  cap = 12,
  baseMs = 0
): CSSProperties {
  return { animationDelay: `${baseMs + Math.min(index, cap) * stepMs}ms` };
}
