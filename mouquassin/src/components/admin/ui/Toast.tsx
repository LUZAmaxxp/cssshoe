"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { EASE, EASE_IN, ORIGIN_BOTTOM } from "@/components/admin/animation";

export interface ToastData {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

const DISMISS_MS = 5000;

export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingRef = useRef(DISMISS_MS);
  const startedRef = useRef(0);
  const idRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const startTimer = useCallback(
    (ms: number) => {
      clearTimer();
      startedRef.current = Date.now();
      timerRef.current = setTimeout(() => setToast(null), ms);
    },
    [clearTimer]
  );

  const show = useCallback(
    (message: string, opts?: { undoLabel?: string; onUndo?: () => void }) => {
      idRef.current += 1;
      remainingRef.current = DISMISS_MS;
      setToast({
        id: idRef.current,
        message,
        undoLabel: opts?.undoLabel,
        onUndo: opts?.onUndo,
      });
      startTimer(DISMISS_MS);
    },
    [startTimer]
  );

  const close = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const pause = useCallback(() => {
    if (!timerRef.current) return;
    clearTimer();
    remainingRef.current = Math.max(
      0,
      remainingRef.current - (Date.now() - startedRef.current)
    );
  }, [clearTimer]);

  const resume = useCallback(() => {
    if (!timerRef.current && remainingRef.current > 0 && remainingRef.current < DISMISS_MS) {
      startTimer(remainingRef.current);
    }
  }, [startTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return { toast, show, close, pause, resume };
}

interface ToastProps {
  toast: ToastData | null;
  onClose: () => void;
  onPause: () => void;
  onResume: () => void;
}

export function Toast({ toast, onClose, onPause, onResume }: ToastProps) {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          role="status"
          aria-live="polite"
          initial={reducedMotion ? false : { opacity: 0, y: 22, x: "-50%" }}
          animate={
            reducedMotion
              ? { opacity: 1, y: 0, x: "-50%" }
              : { opacity: 1, y: [22, -5, 0], x: "-50%" }
          }
          exit={
            reducedMotion
              ? { opacity: 1, x: "-50%" }
              : { opacity: 0, y: 10, x: "-50%", transition: { duration: 0.18, ease: EASE_IN } }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.5, ease: EASE, times: [0, 0.65, 1] }
          }
          onMouseEnter={onPause}
          onMouseLeave={onResume}
          onFocus={onPause}
          onBlur={onResume}
          className="fixed bottom-6 left-1/2 z-50 flex items-center gap-3 rounded-admin-pill bg-charcoal text-cream ps-5 pe-3 py-3 shadow-admin"
          style={{ transformOrigin: ORIGIN_BOTTOM }}
        >
          <span className="text-sm">{toast.message}</span>
          {toast.undoLabel && toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onClose();
              }}
              className="press min-h-11 px-2 rounded-full text-sm font-medium text-brass hover:text-cream"
            >
              {toast.undoLabel}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onClose}
            className="press min-h-11 min-w-11 rounded-full text-cream/60 hover:text-cream flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
