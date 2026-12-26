"use client";

import { useEffect, useRef } from "react";

export interface ElementRefLike {
  readonly current: HTMLElement | null;
}

export interface UseOverlayOptions {
  /** Whether the overlay is mounted and interactive. */
  open: boolean;
  /** Called when Escape is pressed. */
  onClose: () => void;
  /**
   * The dialog surface, or both responsive surfaces when only one is visible.
   * Focus is trapped inside whichever panel is currently rendered.
   */
  panelRef: ElementRefLike | readonly ElementRefLike[];
  /** Element that opened the overlay. Defaults to the focused element at open time. */
  triggerRef?: ElementRefLike;
  /** Optional explicit initial focus. Defaults to the first focusable control in the panel. */
  initialFocusRef?: ElementRefLike;
}

export interface OverlayDialogProps {
  role: "dialog";
  "aria-modal": true;
  tabIndex: -1;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  "summary",
  "[contenteditable='true']",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function toRefs(
  panelRef: ElementRefLike | readonly ElementRefLike[]
): readonly ElementRefLike[] {
  return Array.isArray(panelRef) ? panelRef : [panelRef as ElementRefLike];
}

function isVisible(el: HTMLElement): boolean {
  return el.getClientRects().length > 0;
}

function focusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => isVisible(el) && el.getAttribute("aria-hidden") !== "true"
  );
}

function visiblePanel(refs: readonly ElementRefLike[]): HTMLElement | null {
  const panels = refs
    .map((ref) => ref.current)
    .filter((el): el is HTMLElement => el !== null);
  return panels.find(isVisible) ?? panels[0] ?? null;
}

let scrollLockCount = 0;
let savedBodyOverflow = "";
let savedHtmlOverflow = "";

function lockScroll(): () => void {
  if (scrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }
  scrollLockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow;
    }
  };
}

/**
 * The shared modal contract: scroll lock on body + documentElement, Escape to
 * close, focus moved into the panel, Tab trapped inside it, and focus restored
 * to the trigger on close. Spread `dialogProps` on the panel and label it with
 * its own heading (`aria-labelledby`).
 */
export function useOverlay({
  open,
  onClose,
  panelRef,
  triggerRef,
  initialFocusRef,
}: UseOverlayOptions): { dialogProps: OverlayDialogProps } {
  const optionsRef = useRef({ onClose, panelRef, triggerRef, initialFocusRef });

  useEffect(() => {
    optionsRef.current = { onClose, panelRef, triggerRef, initialFocusRef };
  });

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      optionsRef.current.triggerRef?.current ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    const releaseScroll = lockScroll();

    const focusInitial = () => {
      const panel = visiblePanel(toRefs(optionsRef.current.panelRef));
      const explicit = optionsRef.current.initialFocusRef?.current;
      if (explicit && isVisible(explicit)) {
        explicit.focus({ preventScroll: true });
        return;
      }
      if (!panel) return;
      const first = focusableElements(panel)[0];
      (first ?? panel).focus({ preventScroll: true });
    };

    const frame = requestAnimationFrame(focusInitial);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        optionsRef.current.onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = visiblePanel(toRefs(optionsRef.current.panelRef));
      if (!panel) return;

      const focusables = focusableElements(panel);
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || active === panel || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || active === panel || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown, true);
      releaseScroll();
      const restore = optionsRef.current.triggerRef?.current ?? previouslyFocused;
      if (restore && restore.isConnected) {
        restore.focus({ preventScroll: true });
      }
    };
  }, [open]);

  return {
    dialogProps: {
      role: "dialog",
      "aria-modal": true,
      tabIndex: -1,
    },
  };
}
