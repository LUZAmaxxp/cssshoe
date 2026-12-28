"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Upload, X } from "lucide-react";
import { Card } from "@/components/admin/ui/Card";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { Segmented } from "@/components/admin/ui/Segmented";
import { SectionRail } from "@/components/admin/landing/SectionRail";
import { SlotInspector } from "@/components/admin/landing/SlotInspector";
import { DropOverlay } from "@/components/admin/landing/DropOverlay";
import { LandingPreview } from "@/components/landing/LandingPreview";
import {
  IMAGE_ACCEPT,
  LANDING_SLOTS,
  MEDIA_ACCEPT,
  countBySection,
  getSlotById,
  matchFileToSlot,
  validateImageFile,
  type ImageSlot,
} from "@/lib/landing-images";
import { invalidateLandingContentCache } from "@/lib/useLandingText";

type LayoutMode = "live" | "flat";

function hasDraggedFiles(dataTransfer: DataTransfer | null) {
  return Array.from(dataTransfer?.types ?? []).includes("Files");
}

export function LandingImagesManager() {
  const [images, setImages] = useState<Record<string, string>>({});
  const [mediaTypes, setMediaTypes] = useState<Record<string, "image" | "video">>({});
  const [versions, setVersions] = useState<Record<string, number>>({});
  const [selectedSlotId, setSelectedSlotId] = useState<string>(LANDING_SLOTS[0].id);
  const [uploadingSlots, setUploadingSlots] = useState<Record<string, number | undefined>>({});
  const [errorSlots, setErrorSlots] = useState<Record<string, string | undefined>>({});
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("live");
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState("");
  const [textValues, setTextValues] = useState<
    Record<string, { en?: string; ar?: string; fr?: string }>
  >({});
  const [textLocale, setTextLocale] = useState<"en" | "ar" | "fr">("en");
  const [textSaving, setTextSaving] = useState(false);
  const [textMessage, setTextMessage] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const singleInputRef = useRef<HTMLInputElement>(null);
  const multiInputRef = useRef<HTMLInputElement>(null);
  const pickTargetRef = useRef<string | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setIsMobile(query.matches);
      if (!query.matches) setMobileSheetOpen(false);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!mobileSheetOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSheetOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileSheetOpen]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-media", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          media?: Record<string, { url: string; mediaType: "image" | "video" }>;
        };
        if (cancelled || !data.media) return;
        const nextImages: Record<string, string> = {};
        const nextTypes: Record<string, "image" | "video"> = {};
        for (const [id, value] of Object.entries(data.media)) {
          if (value && typeof value.url === "string") {
            nextImages[id] = value.url;
            nextTypes[id] = value.mediaType === "video" ? "video" : "image";
          }
        }
        setImages(nextImages);
        setMediaTypes(nextTypes);
      } catch {
        // ignore load errors; upload still works
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/landing-content", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          data?: Record<string, string | { en?: string; ar?: string; fr?: string }>;
        };
        if (!cancelled && data.data) {
          const normalized: Record<string, { en?: string; ar?: string; fr?: string }> = {};
          for (const [k, v] of Object.entries(data.data)) {
            if (typeof v === "string") normalized[k] = { en: v };
            else if (v && typeof v === "object") normalized[k] = v;
          }
          setTextValues(normalized);
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveTexts = useCallback(async () => {
    setTextSaving(true);
    setTextMessage("");
    try {
      const res = await fetch("/api/landing-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ data: textValues }),
      });
      if (!res.ok) throw new Error("Save failed");
      invalidateLandingContentCache();
      setTextMessage("Saved.");
      setLiveMessage("Landing section text saved.");
    } catch {
      setTextMessage("Failed to save text.");
    } finally {
      setTextSaving(false);
    }
  }, [textValues]);

  const uploadImage = useCallback(async (slot: ImageSlot, file: File) => {
    const allowVideo = slot.accept === "media";
    const validation = validateImageFile(file, { allowVideo });
    if (validation) {
      setErrorSlots((prev) => ({ ...prev, [slot.id]: validation }));
      setLiveMessage(`${slot.label}: ${validation}`);
      return;
    }

    setErrorSlots((prev) => {
      const next = { ...prev };
      delete next[slot.id];
      return next;
    });
    setUploadingSlots((prev) => ({ ...prev, [slot.id]: undefined }));
    setLiveMessage(`Uploading ${slot.label}...`);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("publicId", slot.target);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const data = (await res.json()) as { url?: unknown; mediaType?: unknown };
      if (typeof data.url !== "string" || !data.url) throw new Error("Upload failed");
      const url = data.url;
      const mediaType = data.mediaType === "video" ? "video" : "image";

      setImages((prev) => ({ ...prev, [slot.id]: url }));
      setMediaTypes((prev) => ({ ...prev, [slot.id]: mediaType }));
      const saveRes = await fetch("/api/landing-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ slotId: slot.id, url, mediaType }),
      }).catch(() => null);
      if (!saveRes || !saveRes.ok) {
        setErrorSlots((prev) => ({
          ...prev,
          [slot.id]: "Uploaded, but failed to save. Refresh and try again.",
        }));
        setLiveMessage(`${slot.label} uploaded but not saved.`);
        return;
      }
      setVersions((prev) => ({ ...prev, [slot.id]: (prev[slot.id] ?? 0) + 1 }));
      setLiveMessage(`${slot.label} image uploaded.`);
    } catch {
      setErrorSlots((prev) => ({ ...prev, [slot.id]: "Upload failed. Try again." }));
      setLiveMessage(`${slot.label} upload failed.`);
    } finally {
      setUploadingSlots((prev) => {
        const next = { ...prev };
        delete next[slot.id];
        return next;
      });
    }
  }, []);

  const handleZoneFiles = useCallback(
    (slotId: string, files: FileList) => {
      const slot = getSlotById(slotId);
      if (!slot) return;
      setSelectedSlotId(slotId);
      if (files.length > 1) {
        setNotice("Only one image per spot. Extra files were skipped.");
      } else {
        setNotice(null);
      }
      const file = files[0];
      if (file) void uploadImage(slot, file);
    },
    [uploadImage]
  );

  const handleGlobalFiles = useCallback(
    (files: File[]) => {
      const unmatched: string[] = [];
      for (const file of files) {
        const slot = matchFileToSlot(file.name, LANDING_SLOTS);
        if (!slot) {
          unmatched.push(file.name);
          continue;
        }
        void uploadImage(slot, file);
      }
      if (unmatched.length > 0) {
        setNotice(`Couldn't match: ${unmatched.join(", ")}. Drop them on an image instead.`);
      } else {
        setNotice(null);
      }
    },
    [uploadImage]
  );

  useEffect(() => {
    const onDragOver = (event: globalThis.DragEvent) => {
      if (hasDraggedFiles(event.dataTransfer)) event.preventDefault();
    };
    const onDrop = (event: globalThis.DragEvent) => {
      if (!hasDraggedFiles(event.dataTransfer)) return;
      if (event.defaultPrevented) return;
      event.preventDefault();
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) handleGlobalFiles(files);
    };

    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [handleGlobalFiles]);

  const handleSelectSlot = useCallback(
    (slotId: string) => {
      setSelectedSlotId(slotId);
      if (isMobile) setMobileSheetOpen(true);
    },
    [isMobile]
  );

  const handlePickFile = useCallback(
    (slotId: string) => {
      const slot = getSlotById(slotId);
      if (!slot) return;
      setSelectedSlotId(slotId);
      if (isMobile) setMobileSheetOpen(true);
      pickTargetRef.current = slotId;
      singleInputRef.current?.click();
    },
    [isMobile]
  );

  const handleSingleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    const slotId = pickTargetRef.current;
    pickTargetRef.current = null;
    if (!file || !slotId) return;
    const slot = getSlotById(slotId);
    if (slot) void uploadImage(slot, file);
  };

  const handleMultiInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length > 0) handleGlobalFiles(files);
  };

  const counts = useMemo(() => countBySection(images, LANDING_SLOTS), [images]);
  const totalSlots = LANDING_SLOTS.length;
  const addedCount = useMemo(
    () => LANDING_SLOTS.reduce((total, slot) => total + (images[slot.id] ? 1 : 0), 0),
    [images]
  );
  const progressPercent = totalSlots > 0 ? (addedCount / totalSlots) * 100 : 0;

  const previewImages = useMemo(() => {
    const next: Record<string, string> = {};
    for (const [slotId, url] of Object.entries(images)) {
      if (!url) continue;
      const version = versions[slotId];
      next[slotId] = version ? `${url}${url.includes("?") ? "&" : "?"}v=${version}` : url;
    }
    return next;
  }, [images, versions]);

  const selectedSlot = getSlotById(selectedSlotId) ?? LANDING_SLOTS[0];
  const selectedUploading = Object.prototype.hasOwnProperty.call(uploadingSlots, selectedSlot.id);
  const selectedError = errorSlots[selectedSlot.id];
  const selectedImage = images[selectedSlot.id];

  return (
    <div>
      <PageHeader
        title="Landing images"
        subtitle="Drag a photo onto any image below. It uploads and appears in the preview right away."
        action={
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-[132px]">
              <p className="text-sm text-admin-muted">
                {addedCount} of {totalSlots} images added
              </p>
              <div
                className="mt-2 h-1 w-full overflow-hidden rounded-full bg-charcoal/10"
                role="progressbar"
                aria-label="Landing image upload progress"
                aria-valuemin={0}
                aria-valuemax={totalSlots}
                aria-valuenow={addedCount}
              >
                <div
                  className="h-full rounded-full bg-brass transition-[width] duration-[250ms] motion-reduce:transition-none"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => multiInputRef.current?.click()}
              className="press inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-charcoal px-5 py-2.5 text-base md:text-sm text-cream transition-colors duration-[250ms] hover:bg-charcoal/85 motion-reduce:transition-none"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Add several files
            </button>
          </div>
        }
      />

      <input
        ref={singleInputRef}
        type="file"
        accept={selectedSlot.accept === "media" ? MEDIA_ACCEPT : IMAGE_ACCEPT}
        className="hidden"
        onChange={handleSingleInputChange}
      />
      <input
        ref={multiInputRef}
        type="file"
        accept={MEDIA_ACCEPT}
        multiple
        className="hidden"
        onChange={handleMultiInputChange}
      />

      <p className="sr-only" role="status" aria-live="polite">
        {liveMessage}
      </p>

      {notice && (
        <div
          role="status"
          className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-border bg-admin-card px-4 py-3 text-base md:text-sm text-charcoal"
        >
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNotice(null)}
            className="press flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-charcoal/70 transition-colors duration-[250ms] hover:bg-charcoal/5 hover:text-charcoal motion-reduce:transition-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-[220px_minmax(0,1fr)_320px]">
        <div className="min-w-0 md:col-span-2 lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:sticky lg:top-6">
          <SectionRail counts={counts} />
        </div>

        <Card className="admin-rise min-w-0 p-5 md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-medium text-charcoal">Landing page preview</h2>
            <div className="hidden md:block">
              <Segmented<LayoutMode>
                options={[
                  { value: "live", label: "Live layout" },
                  { value: "flat", label: "Flat" },
                ]}
                value={layoutMode}
                onChange={setLayoutMode}
                ariaLabel="Landing preview layout"
              />
            </div>
          </div>
          <div className="mt-5">
            <LandingPreview
              images={previewImages}
              mediaTypes={mediaTypes}
              editable
              selectedSlotId={selectedSlotId}
              uploadingSlots={uploadingSlots}
              errorSlots={errorSlots}
              flat={layoutMode === "flat" || isMobile}
              onSelectSlot={handleSelectSlot}
              onFilesDropped={handleZoneFiles}
              onPickFile={handlePickFile}
              dragging={isDraggingFiles}
            />
          </div>
        </Card>

        <aside className="hidden min-w-0 md:block md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:sticky lg:top-6">
          <SlotInspector
            slot={selectedSlot}
            image={selectedImage}
            uploading={selectedUploading}
            uploadProgress={uploadingSlots[selectedSlot.id]}
            error={selectedError}
            onPickFile={handlePickFile}
            onFilesDropped={handleZoneFiles}
          />
        </aside>
      </div>

      <Card className="admin-rise p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans text-base font-medium text-charcoal">Section text</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Change landing section text per language. Leave empty to use the default translation.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-border bg-white p-1">
              {(["en", "ar", "fr"] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setTextLocale(loc)}
                  className={`rounded-full px-3 py-1.5 text-[11px] transition-colors ${textLocale === loc ? "bg-charcoal text-cream" : "text-charcoal/70 hover:text-charcoal"}`}
                >
                  {loc}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={saveTexts}
              disabled={textSaving}
              className="rounded-full bg-charcoal px-4 py-2 text-[11px] text-cream transition-opacity disabled:opacity-60"
            >
              {textSaving ? "Saving..." : "Save text"}
            </button>
          </div>
        </div>
        {textMessage && <p className="mt-3 text-sm text-muted-foreground">{textMessage}</p>}
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            {
              title: "New Arrivals",
              keys: [
                ["newArrivals.eyebrow", "Eyebrow"],
                ["newArrivals.title", "Title"],
                ["newArrivals.cta", "Button"],
              ],
            },
            {
              title: "Art of the Shoe",
              keys: [
                ["artOfShoe.subtitle", "Subtitle"],
                ["artOfShoe.title", "Title"],
                ["artOfShoe.body", "Body"],
                ["artOfShoe.cta", "Button"],
              ],
            },
            {
              title: "Categories",
              keys: [
                ["categories.title", "Section title"],
                ["categories.tuxedo", "Tuxedo label"],
                ["categories.moccasin", "Moccasin label"],
                ["categories.accessories", "Accessories label"],
              ],
            },
            {
              title: "Craftsmanship",
              keys: [
                ["craft.title", "Title"],
                ["craft.body", "Body"],
                ["craft.cta", "Button"],
              ],
            },
          ].map((group) => (
            <div key={group.title} className="rounded-2xl border border-border bg-cream/40 p-4">
              <p className="text-[11px] text-muted-foreground">{group.title}</p>
              <div className="mt-3 space-y-3">
                {group.keys.map(([key, label]) => {
                  const value = textValues[key]?.[textLocale] ?? "";
                  return (
                    <label key={key} className="block">
                      <span className="mb-1 block text-xs text-charcoal/70">
                        {label} <span className="text-charcoal/40">({textLocale})</span>
                      </span>
                      {key.endsWith(".body") ? (
                        <textarea
                          value={value}
                          onChange={(e) =>
                            setTextValues((prev) => ({
                              ...prev,
                              [key]: { ...(prev[key] ?? {}), [textLocale]: e.target.value },
                            }))
                          }
                          rows={3}
                          className="w-full rounded-lg border border-border bg-white px-3 py-2 text-base md:text-sm text-charcoal outline-none focus:border-charcoal/40"
                          dir={textLocale === "ar" ? "rtl" : "ltr"}
                        />
                      ) : (
                        <input
                          value={value}
                          onChange={(e) =>
                            setTextValues((prev) => ({
                              ...prev,
                              [key]: { ...(prev[key] ?? {}), [textLocale]: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-border bg-white px-3 py-2 text-base md:text-sm text-charcoal outline-none focus:border-charcoal/40"
                          dir={textLocale === "ar" ? "rtl" : "ltr"}
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {isMobile && mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`Selected image: ${selectedSlot.label}`}
        >
          <button
            type="button"
            aria-label="Close selected image"
            onClick={() => setMobileSheetOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-charcoal/40"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-background p-4 pb-6 shadow-admin">
            <SlotInspector
              slot={selectedSlot}
              image={selectedImage}
              uploading={selectedUploading}
              uploadProgress={uploadingSlots[selectedSlot.id]}
              error={selectedError}
              onPickFile={handlePickFile}
              onFilesDropped={handleZoneFiles}
              onClose={() => setMobileSheetOpen(false)}
            />
          </div>
        </div>
      )}

      <DropOverlay onDraggingChange={setIsDraggingFiles} />
    </div>
  );
}
