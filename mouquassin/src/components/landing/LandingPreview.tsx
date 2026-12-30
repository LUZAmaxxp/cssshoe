import Image from "next/image";
import { SlotZone } from "@/components/admin/landing/SlotZone";
import {
  LANDING_SECTIONS,
  countBySection,
  getSectionSlots,
  getSlotById,
  type SectionId,
} from "@/lib/landing-images";

/** Image URLs keyed by slot id (arrivals-01..05, category-*, craft-poster). */
export type LandingImages = Record<string, string>;
export type LandingMediaTypes = Record<string, "image" | "video">;

const ARRIVAL_IDS = ["arrivals-01", "arrivals-02", "arrivals-03", "arrivals-04", "arrivals-05"];
const CATEGORY_IDS = ["category-tuxedo", "category-moccasin", "category-accessories"];

interface ImageBoxProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/** Image with a monogram placeholder when no slot image is uploaded. */
function ImageBox({ src, alt, className, imgClassName }: ImageBoxProps) {
  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {src ? (
        <Image src={src} alt={alt} fill className={`object-cover ${imgClassName ?? ""}`} />
      ) : (
        <Monogram />
      )}
    </div>
  );
}

/** M monogram placeholder for slots without an uploaded image. */
function Monogram() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-secondary">
      <span className="font-heading text-2xl text-muted-foreground">M</span>
    </div>
  );
}

function SectionHeading({ children }: { children: string }) {
  return <h2 className="text-base font-medium text-charcoal">{children}</h2>;
}

function NewArrivals({ images }: { images: LandingImages }) {
  return (
    <section>
      <SectionHeading>New arrivals</SectionHeading>
      <p className="mt-2 text-sm text-muted-foreground">Position photos used by the New arrivals section (when set).</p>
      <div className="mt-4 grid grid-cols-5 gap-3">
        {ARRIVAL_IDS.map((id, i) => (
          <div key={id} className="flex flex-col items-center gap-2">
            <div className="relative aspect-[3/4] w-full">
              <ImageBox src={images[id]} alt={id} className="h-full w-full" />
            </div>
            <span className="text-[11px] text-muted-foreground">Position {i + 1}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function CategoryTriptych({ images }: { images: LandingImages }) {
  return (
    <section>
      <SectionHeading>Categories</SectionHeading>
      <div className="mt-4 grid grid-cols-3 gap-4">
        {CATEGORY_IDS.map((id) => (
          <div key={id} className="relative aspect-[3/4]">
            <ImageBox src={images[id]} alt={id} className="h-full w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}

function CraftsmanshipBlock({
  images,
  mediaTypes,
}: {
  images: LandingImages;
  mediaTypes?: LandingMediaTypes;
}) {
  const src = images["craft-poster"];
  const isVideo = mediaTypes?.["craft-poster"] === "video" || src?.match(/\.(mp4|webm)(\?|$)/i);
  return (
    <section>
      <SectionHeading>Craftsmanship</SectionHeading>
      <div className="mt-4 flex gap-4">
        <div className="relative h-[180px] w-1/2 overflow-hidden bg-[#e3dbcd]">
          {src ? (
            isVideo ? (
              <video
                src={src}
                className="h-full w-full object-cover"
                muted
                playsInline
                loop
                autoPlay
              />
            ) : (
              <ImageBox src={src} alt="Craftsmanship" className="h-full w-full" />
            )
          ) : (
            <Monogram />
          )}
        </div>
        <div className="w-1/2">
          <h3 className="mt-2 font-heading text-2xl leading-snug text-charcoal">The Craft</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Craftsmanship media (image or video) used on the home page.
          </p>
        </div>
      </div>
    </section>
  );
}

export interface LandingPreviewProps {
  images: LandingImages;
  mediaTypes?: LandingMediaTypes;
  editable?: boolean;
  selectedSlotId?: string;
  uploadingSlots?: Record<string, number | undefined>;
  errorSlots?: Record<string, string | undefined>;
  flat?: boolean;
  onSelectSlot?: (slotId: string) => void;
  onFilesDropped?: (slotId: string, files: FileList) => void;
  onPickFile?: (slotId: string) => void;
  dragging?: boolean;
}

function sectionTitle(id: SectionId) {
  return LANDING_SECTIONS.find((section) => section.id === id)?.title ?? "";
}

function EditableSectionHeader({
  id,
  done,
  total,
}: {
  id: SectionId;
  done: number;
  total: number;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="font-sans text-sm font-medium text-charcoal">{sectionTitle(id)}</h3>
      <p className="text-xs text-admin-muted">
        {done} of {total} {total === 1 ? "image" : "images"}
      </p>
    </div>
  );
}

function EditablePreview({
  images,
  mediaTypes,
  selectedSlotId,
  uploadingSlots,
  errorSlots,
  flat = false,
  onSelectSlot,
  onFilesDropped,
  onPickFile,
  dragging = false,
}: Omit<LandingPreviewProps, "editable">) {
  const counts = countBySection(images);
  const arrivalSlots = getSectionSlots("carousel");
  const categorySlots = getSectionSlots("categories");
  const craftSlot = getSectionSlots("craft")[0];

  const renderSlot = (slotId: string) => {
    const slot = getSlotById(slotId);
    if (!slot) return null;
    const uploading = uploadingSlots
      ? Object.prototype.hasOwnProperty.call(uploadingSlots, slotId)
      : false;
    return (
      <SlotZone
        slot={slot}
        image={images[slotId]}
        mediaType={mediaTypes?.[slotId] === "video" ? "video" : "image"}
        acceptLabel={slot.accept === "media" ? "Drop image or video" : "Drop image"}
        selected={selectedSlotId === slotId}
        uploading={uploading}
        uploadProgress={uploadingSlots?.[slotId]}
        error={errorSlots?.[slotId]}
        dragging={dragging}
        onSelect={onSelectSlot}
        onFilesDropped={onFilesDropped}
        onPickFile={onPickFile}
      />
    );
  };

  return (
    <div className="space-y-8">
      <section className="scroll-mt-6 rounded-2xl border border-border bg-background p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-sans text-sm font-medium text-charcoal">Hero</h3>
          <p className="text-xs text-admin-muted">Static / package-managed</p>
        </div>
        <p className="mt-2 text-sm text-admin-muted">
          The hero image and intro-to-arrivals transition are managed by the hero package (`/shoe3d/landing/hero/*` and `/transitions/into-the-shoe/*`), not by landing image slots.
        </p>
      </section>

      <section id="landing-section-carousel" className="scroll-mt-6">
        <EditableSectionHeader
          id="carousel"
          done={counts.carousel.done}
          total={counts.carousel.total}
        />
        <p className="mt-2 text-sm text-admin-muted">Position photos used by the New arrivals section (when set). They do not replace product data.</p>
        <div className="mt-3 rounded-2xl bg-background p-6">
          <div className="grid grid-cols-2 gap-4 min-[480px]:grid-cols-5">
            {arrivalSlots.map((slot, index) => (
              <div key={slot.id} className="flex min-w-0 flex-col items-center gap-2">
                <div className="aspect-[3/4] w-full max-w-[180px]">
                  {renderSlot(slot.id)}
                </div>
                <span className="text-[11px] text-admin-muted">Position {index + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="landing-section-categories" className="scroll-mt-6">
        <EditableSectionHeader
          id="categories"
          done={counts.categories.done}
          total={counts.categories.total}
        />
        <div className="mt-3 grid grid-cols-1 gap-4 rounded-2xl bg-background p-6 min-[480px]:grid-cols-3">
          {categorySlots.map((slot) => (
            <div key={slot.id} className="flex min-w-0 flex-col items-center gap-2">
              <div className="aspect-[10/13] w-full max-w-[200px]">{renderSlot(slot.id)}</div>
              <span className="text-[11px] text-admin-muted">{slot.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="landing-section-craft" className="scroll-mt-6">
        <EditableSectionHeader id="craft" done={counts.craft.done} total={counts.craft.total} />
        <div className="mt-3 flex flex-col gap-6 rounded-2xl bg-background p-6 md:flex-row md:items-center">
          {craftSlot && (
            <div className="h-[210px] w-full max-w-[320px] shrink-0 self-center md:self-auto">
              {renderSlot(craftSlot.id)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-lg font-medium text-charcoal">The Craft</p>
            <p className="mt-2 text-sm text-admin-muted">
              Craftsmanship section media used on the home page (image or video).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function LandingPreview({
  images,
  mediaTypes,
  editable = false,
  selectedSlotId,
  uploadingSlots,
  errorSlots,
  flat = false,
  onSelectSlot,
  onFilesDropped,
  onPickFile,
  dragging = false,
}: LandingPreviewProps) {
  if (!editable) {
    return (
      <div className="space-y-10">
        <section className="rounded-2xl border border-border bg-background p-6">
          <SectionHeading>Hero</SectionHeading>
          <p className="mt-2 text-sm text-muted-foreground">Static / package-managed (not an admin upload slot).</p>
        </section>
        <NewArrivals images={images} />
        <CategoryTriptych images={images} />
        <CraftsmanshipBlock images={images} mediaTypes={mediaTypes} />
      </div>
    );
  }

  return (
    <EditablePreview
      images={images}
      mediaTypes={mediaTypes}
      selectedSlotId={selectedSlotId}
      uploadingSlots={uploadingSlots}
      errorSlots={errorSlots}
      flat={flat}
      onSelectSlot={onSelectSlot}
      onFilesDropped={onFilesDropped}
      onPickFile={onPickFile}
      dragging={dragging}
    />
  );
}
