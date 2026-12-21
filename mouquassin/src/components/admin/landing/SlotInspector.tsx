"use client";

import { useRef, useState, type DragEvent } from "react";
import { Upload, X } from "lucide-react";
import { Card } from "@/components/admin/ui/Card";
import { getSlotMeta, type ImageSlot } from "@/lib/landing-images";

interface SlotInspectorProps {
  slot: ImageSlot;
  image?: string;
  uploading?: boolean;
  uploadProgress?: number;
  error?: string;
  onPickFile: (slotId: string) => void;
  onFilesDropped: (slotId: string, files: FileList) => void;
  onClose?: () => void;
}

function hasDraggedFiles(event: DragEvent<HTMLDivElement>) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

export function SlotInspector({
  slot,
  image,
  uploading = false,
  uploadProgress,
  error,
  onPickFile,
  onFilesDropped,
  onClose,
}: SlotInspectorProps) {
  const [dragOver, setDragOver] = useState(false);
  const dragDepthRef = useRef(0);
  const meta = getSlotMeta(slot.id);

  const resetDrag = () => {
    dragDepthRef.current = 0;
    setDragOver(false);
  };

  const statusText = uploading
    ? typeof uploadProgress === "number"
      ? `Uploading ${Math.round(uploadProgress)}%`
      : "Uploading"
    : error
      ? error
      : image
        ? "Uploaded"
        : "Waiting for a file";

  return (
    <>
      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Selected image</p>
            <h2 className="mt-1 font-heading text-2xl text-charcoal">{slot.label}</h2>
          </div>
          {onClose && (
            <button
              type="button"
              aria-label="Close selected image"
              onClick={onClose}
              className="press flex min-h-11 min-w-11 items-center justify-center rounded-full text-charcoal/70 transition-colors duration-[250ms] hover:bg-charcoal/5 hover:text-charcoal motion-reduce:transition-none"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {error && !uploading ? (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {statusText}
          </p>
        ) : (
          <p className="mt-1 text-sm text-admin-muted">{statusText}</p>
        )}

        <div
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
            if (files && files.length > 0) onFilesDropped(slot.id, files);
          }}
          className={`mt-4 flex h-[170px] flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] border-dashed p-4 text-center transition-[color,background-color,border-color] duration-[250ms] motion-reduce:transition-none ${
            dragOver
              ? "border-2 border-brass bg-brass/[0.18] text-charcoal"
              : "border-[#a79c8a] bg-charcoal/[0.03]"
          }`}
        >
          <Upload
            className={`h-5 w-5 ${dragOver ? "text-charcoal" : "text-admin-muted"}`}
            aria-hidden="true"
          />
          <p className={`text-sm ${dragOver ? "text-charcoal" : "text-admin-muted"}`}>
            {dragOver ? "Release to upload" : "Drop an image here or choose a file"}
          </p>
          <button
            type="button"
            disabled={uploading}
            onClick={() => onPickFile(slot.id)}
            className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-sm text-cream transition-colors duration-[250ms] hover:bg-charcoal/85 motion-reduce:transition-none disabled:cursor-wait disabled:opacity-70"
          >
            Choose file
          </button>
        </div>

        <dl className="mt-5 space-y-3">
          <div>
            <dt className="text-xs text-admin-muted">Target</dt>
            <dd className="mt-0.5 break-all text-sm text-charcoal">{slot.target}</dd>
          </div>
          <div>
            <dt className="text-xs text-admin-muted">Recommended</dt>
            <dd className="mt-0.5 text-sm text-charcoal">{meta?.recommended ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-admin-muted">Shown as</dt>
            <dd className="mt-0.5 text-sm text-charcoal">{meta?.shownAs ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-4 p-4">
        <p className="text-xs leading-5 text-admin-muted">
          Drop several files at once. Drag files anywhere on this page. We match them to images by
          file name, for example arrivals-04.jpg.
        </p>
      </Card>
    </>
  );
}
