"use client";

import { useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import { AlertCircle, Check, Upload } from "lucide-react";
import type { ImageSlot } from "@/lib/landing-images";

type ZoneSlot = Pick<ImageSlot, "id" | "label">;

export interface SlotZoneProps {
  slot: ZoneSlot;
  image?: string;
  mediaType?: "image" | "video";
  selected?: boolean;
  uploading?: boolean;
  uploadProgress?: number;
  error?: string;
  dragging?: boolean;
  acceptLabel?: string;
  onSelect?: (slotId: string) => void;
  onFilesDropped?: (slotId: string, files: FileList) => void;
  onPickFile?: (slotId: string) => void;
  className?: string;
}

function hasDraggedFiles(event: DragEvent<HTMLButtonElement>) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

export function SlotZone({
  slot,
  image,
  mediaType = "image",
  selected = false,
  uploading = false,
  uploadProgress,
  error,
  dragging = false,
  acceptLabel = "Drop image",
  onSelect,
  onFilesDropped,
  onPickFile,
  className = "",
}: SlotZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  const resetDrag = () => {
    dragDepthRef.current = 0;
    setDragOver(false);
  };

  const state = uploading
    ? "uploading"
    : dragOver
      ? "drag_over"
      : error
        ? "error"
        : image
          ? "uploaded"
          : "empty";

  const stateClass = uploading
    ? "border-[1.5px] border-solid border-border bg-white text-charcoal"
    : dragOver
      ? "border-2 border-dashed border-brass bg-brass/[0.18] text-charcoal"
      : error
        ? "border-[1.5px] border-dashed border-red-600/60 bg-charcoal/[0.03] text-red-700 hover:border-red-600"
        : image
          ? "border-0 bg-charcoal/[0.03] text-charcoal"
          : "border-[1.5px] border-dashed border-[#a79c8a] bg-charcoal/[0.03] text-admin-muted hover:border-charcoal hover:text-charcoal";

  const dimWhileDragging = dragging && image && !dragOver && !uploading ? "opacity-[0.85]" : "";

  const progress =
    typeof uploadProgress === "number" ? Math.max(0, Math.min(100, uploadProgress)) : null;
  const uploadingLabel = progress === null ? "Uploading" : `Uploading ${Math.round(progress)}%`;

  return (
    <button
      type="button"
      data-state={state}
      data-selected={selected ? "true" : undefined}
      aria-label={image ? `Replace image: ${slot.label}` : `Upload image: ${slot.label}`}
      aria-busy={uploading || undefined}
      disabled={uploading}
      onFocus={() => {
        if (!uploading) onSelect?.(slot.id);
      }}
      onClick={() => {
        if (uploading) return;
        onSelect?.(slot.id);
        onPickFile?.(slot.id);
      }}
      onDragEnter={(event) => {
        if (uploading || !hasDraggedFiles(event)) return;
        dragDepthRef.current += 1;
        setDragOver(true);
      }}
      onDragOver={(event) => {
        if (uploading || !hasDraggedFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setDragOver(false);
      }}
      onDrop={(event) => {
        if (uploading) return;
        event.preventDefault();
        event.stopPropagation();
        resetDrag();
        const files = event.dataTransfer?.files;
        if (files && files.length > 0) onFilesDropped?.(slot.id, files);
      }}
      className={`group relative flex h-full min-h-11 w-full min-w-11 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl p-2 text-center transition-[color,background-color,border-color,opacity] duration-[250ms] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait ${stateClass} ${
        selected ? "ring-2 ring-charcoal ring-offset-[3px] ring-offset-admin-card" : ""
      } ${dimWhileDragging} ${className}`}
    >
      {uploading ? (
        <span className="flex w-full flex-col items-center gap-2 px-1">
          <span className="text-[11px] font-medium leading-tight">{uploadingLabel}</span>
          <span
            className="h-1 w-full overflow-hidden rounded-full bg-charcoal/10"
            aria-hidden="true"
          >
            {progress !== null ? (
              <span
                className="block h-full rounded-full bg-charcoal"
                style={{ width: `${progress}%` }}
              />
            ) : (
              <span
                className="admin-chart-bar block h-full w-1/2 origin-left rounded-full bg-charcoal"
                style={{
                  animationDuration: "0.8s",
                  animationIterationCount: "infinite",
                  animationDirection: "alternate",
                }}
              />
            )}
          </span>
        </span>
      ) : dragOver ? (
        <>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight">Release to upload</span>
        </>
      ) : error ? (
        <>
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <span className="line-clamp-3 text-[11px] font-medium leading-tight">{error}</span>
        </>
      ) : image ? (
        <>
          {mediaType === "video" ? (
            <video
              src={image}
              className="absolute inset-0 h-full w-full rounded-xl object-cover"
              muted
              playsInline
              loop
              autoPlay
            />
          ) : (
            <Image
              src={image}
              alt={slot.label}
              fill
              sizes="(min-width: 1024px) 200px, 50vw"
              className="rounded-xl object-cover"
            />
          )}
          <span
            className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-admin-card text-charcoal shadow-admin"
            aria-hidden="true"
          >
            <Check className="h-3 w-3" strokeWidth={2.5} />
          </span>
          <span
            className="absolute inset-0 flex items-center justify-center rounded-xl bg-charcoal/55 px-1 text-[11px] font-medium text-cream opacity-0 transition-opacity duration-[250ms] group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
            aria-hidden="true"
          >
            Replace
          </span>
        </>
      ) : (
        <>
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span className="text-[11px] font-medium leading-tight">{acceptLabel}</span>
        </>
      )}
    </button>
  );
}
