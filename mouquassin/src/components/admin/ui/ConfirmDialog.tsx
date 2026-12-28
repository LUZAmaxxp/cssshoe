"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { EASE, EASE_IN } from "@/components/admin/animation";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busyLabel?: string;
  tone?: "danger" | "default";
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busyLabel,
  tone = "default",
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const reduce = useReducedMotion() ?? false;
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-charcoal/35"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE_IN } }}
            transition={{ duration: 0.2, ease: EASE }}
            onClick={() => {
              if (!busy) onClose();
            }}
          />
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.18, ease: EASE_IN } }}
            transition={{ duration: 0.24, ease: EASE }}
            className="relative w-full max-w-[440px] rounded-[20px] border border-border bg-cream p-6 shadow-admin"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-sans text-lg font-medium tracking-[-0.01em] text-charcoal">
                  {title}
                </h2>
                {description && (
                  <p className="mt-2 text-sm leading-6 text-admin-muted">{description}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                disabled={busy}
                className="press -mr-2 -mt-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-charcoal/55 transition-colors hover:bg-charcoal/5 hover:text-charcoal disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={onClose}
                disabled={busy}
                className="press inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 py-2 text-sm text-charcoal transition-colors hover:bg-charcoal/[0.04] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`press inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm text-cream transition-colors disabled:opacity-50 ${
                  tone === "danger"
                    ? "bg-burgundy hover:bg-[#6d1a2a]"
                    : "bg-charcoal hover:bg-charcoal/90"
                }`}
              >
                {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
