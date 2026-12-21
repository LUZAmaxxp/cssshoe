"use client";

import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";

interface DropOverlayProps {
  onDraggingChange?: (dragging: boolean) => void;
}

function hasFiles(dataTransfer: DataTransfer | null) {
  return Array.from(dataTransfer?.types ?? []).includes("Files");
}

export function DropOverlay({ onDraggingChange }: DropOverlayProps) {
  const [visible, setVisible] = useState(false);
  const counterRef = useRef(0);
  const visibleRef = useRef(false);
  const onChangeRef = useRef(onDraggingChange);

  useEffect(() => {
    onChangeRef.current = onDraggingChange;
  }, [onDraggingChange]);

  useEffect(() => {
    const update = (next: boolean) => {
      if (visibleRef.current === next) return;
      visibleRef.current = next;
      setVisible(next);
      onChangeRef.current?.(next);
    };

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event.dataTransfer)) return;
      counterRef.current += 1;
      update(true);
    };

    const onDragOver = (event: DragEvent) => {
      if (hasFiles(event.dataTransfer)) event.preventDefault();
    };

    const onDragLeave = () => {
      counterRef.current = Math.max(0, counterRef.current - 1);
      if (counterRef.current === 0) update(false);
    };

    const onDrop = () => {
      counterRef.current = 0;
      update(false);
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop, true);
    window.addEventListener("dragend", onDrop, true);

    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop, true);
      window.removeEventListener("dragend", onDrop, true);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="admin-rise pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-background/70 p-6 backdrop-blur-[2px]"
      role="status"
      aria-live="polite"
    >
      <div className="flex max-w-sm flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-brass bg-admin-card px-8 py-6 text-center shadow-admin">
        <Upload className="h-6 w-6 text-charcoal" aria-hidden="true" />
        <p className="text-base font-medium text-charcoal">
          Drop files to match them to images by name
        </p>
      </div>
    </div>
  );
}
