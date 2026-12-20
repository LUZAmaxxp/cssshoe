"use client";

import { useCallback, useEffect, useRef } from "react";

const MAX_PULL = 26; // px the container may travel past its edge
const RESISTANCE = 0.32; // how much of the input is passed through
const SETTLE_MS = 140; // quiet time before the band springs back
const SETTLE_ANIMATION_MS = 460; // matches `.rb-x.rb-banding` transition

/**
 * Rubber-band resistance for horizontally scrollable rows (tables, filter
 * bars). When the user keeps scrolling past the first/last column the
 * container is dragged along with them and then springs back, instead of
 * stopping dead.
 *
 * Only `transform` is written, so the band never triggers layout — same
 * compositor-only rule as the rest of the admin motion.
 *
 * Exposed as a **callback ref**, not a plain ref + effect: these tables render
 * behind a loading state, so on first mount the node does not exist yet. An
 * effect with `[]` would read `null` once and never attach. A callback ref is
 * called with the real node whenever it actually shows up (and with `null` on
 * teardown), which is exactly the lifecycle the listener needs.
 *
 * Vertical scrolling is left entirely to the browser, and the effect is
 * skipped entirely under `prefers-reduced-motion`.
 */
export function useRubberBandX<T extends HTMLElement>() {
  const detachRef = useRef<(() => void) | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Belt and braces: drop listeners if the whole tree unmounts.
  useEffect(() => () => detachRef.current?.(), []);

  return useCallback((node: T | null) => {
    // Whatever was attached to the previous node goes first.
    detachRef.current?.();
    detachRef.current = null;
    if (settleTimer.current) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const springBack = () => {
      node.classList.add("rb-banding");
      node.style.transform = "";
      window.setTimeout(() => node.classList.remove("rb-banding"), SETTLE_ANIMATION_MS);
    };

    const onWheel = (event: WheelEvent) => {
      // Only horizontal input; vertical wheel stays native.
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;

      const max = node.scrollWidth - node.clientWidth;
      if (max <= 0) return;

      const atStart = node.scrollLeft <= 0;
      const atEnd = node.scrollLeft >= max - 1;
      const pullingStart = atStart && event.deltaX < 0;
      const pullingEnd = atEnd && event.deltaX > 0;
      if (!pullingStart && !pullingEnd) return;

      event.preventDefault();

      const previous = Number(node.dataset.rbPull || 0);
      const pulled = previous + event.deltaX * RESISTANCE;
      const clamped = Math.max(-MAX_PULL, Math.min(MAX_PULL, pulled));

      node.classList.remove("rb-banding");
      node.style.transform = `translate3d(${clamped.toFixed(2)}px, 0, 0)`;
      node.dataset.rbPull = String(clamped);

      if (settleTimer.current) clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(() => {
        delete node.dataset.rbPull;
        springBack();
      }, SETTLE_MS);
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    detachRef.current = () => {
      node.removeEventListener("wheel", onWheel);
      if (settleTimer.current) {
        clearTimeout(settleTimer.current);
        settleTimer.current = null;
      }
    };
  }, []);
}
