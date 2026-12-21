export type SectionId = "carousel" | "artOfShoe" | "categories" | "craft";

export interface ImageSlot {
  id: string;
  label: string;
  target: string;
  section: SectionId;
  accept?: "image" | "media";
}

export interface LandingSection {
  id: SectionId;
  name: string;
  title: string;
  slotIds: string[];
}

export interface SectionCount {
  done: number;
  total: number;
}

export type SectionCounts = Record<SectionId, SectionCount>;

export interface SlotMeta {
  slotId: string;
  width: number;
  height: number;
  ratio: "3:4" | "4:5" | "3:2";
  size: string;
  recommended: string;
  shownAs: string;
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const ALLOWED_MEDIA_TYPES = [...ALLOWED_IMAGE_TYPES, "video/mp4", "video/webm"] as const;

export const IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(",");
export const MEDIA_ACCEPT = ALLOWED_MEDIA_TYPES.join(",");

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

export const LANDING_SLOTS: ImageSlot[] = [
  {
    id: "arrivals-01",
    label: "Arrivals 01",
    target: "lyzane/landing/arrivals-01.jpg",
    section: "carousel",
  },
  {
    id: "arrivals-02",
    label: "Arrivals 02",
    target: "lyzane/landing/arrivals-02.jpg",
    section: "carousel",
  },
  {
    id: "arrivals-03",
    label: "Arrivals 03",
    target: "lyzane/landing/arrivals-03.jpg",
    section: "carousel",
  },
  {
    id: "arrivals-04",
    label: "Arrivals 04",
    target: "lyzane/landing/arrivals-04.jpg",
    section: "carousel",
  },
  {
    id: "arrivals-05",
    label: "Arrivals 05",
    target: "lyzane/landing/arrivals-05.jpg",
    section: "carousel",
  },
  {
    id: "art-of-shoe",
    label: "Art of the shoe",
    target: "lyzane/landing/art-of-shoe.jpg",
    section: "artOfShoe",
  },
  {
    id: "category-tuxedo",
    label: "Tuxedo",
    target: "lyzane/landing/category-tuxedo.jpg",
    section: "categories",
  },
  {
    id: "category-moccasin",
    label: "Moccasin",
    target: "lyzane/landing/category-moccasin.jpg",
    section: "categories",
  },
  {
    id: "category-accessories",
    label: "Accessories",
    target: "lyzane/landing/category-accessories.jpg",
    section: "categories",
  },
  {
    id: "craft-poster",
    label: "Craftsmanship",
    target: "lyzane/landing/craft-media",
    section: "craft",
    accept: "media",
  },
];

export const LANDING_SECTIONS: LandingSection[] = [
  {
    id: "carousel",
    name: "New arrivals",
    title: "1 � New arrivals carousel",
    slotIds: LANDING_SLOTS.filter((slot) => slot.section === "carousel").map((slot) => slot.id),
  },
  {
    id: "artOfShoe",
    name: "Art of the shoe",
    title: "2 � Art of the shoe",
    slotIds: LANDING_SLOTS.filter((slot) => slot.section === "artOfShoe").map((slot) => slot.id),
  },
  {
    id: "categories",
    name: "Categories",
    title: "3 � Category photos",
    slotIds: LANDING_SLOTS.filter((slot) => slot.section === "categories").map((slot) => slot.id),
  },
    {
    id: "craft",
    name: "Craftsmanship",
    title: "4 � Craftsmanship",
    slotIds: LANDING_SLOTS.filter((slot) => slot.section === "craft").map((slot) => slot.id),
  },
];

const SECTION_SIZES: Record<
  SectionId,
  { width: number; height: number; ratio: SlotMeta["ratio"] }
> = {
  carousel: { width: 1200, height: 1600, ratio: "3:4" },
  artOfShoe: { width: 1200, height: 1500, ratio: "4:5" },
  categories: { width: 1200, height: 1600, ratio: "3:4" },
  craft: { width: 1600, height: 1067, ratio: "3:2" },
};

export function getSlotById(slotId: string): ImageSlot | undefined {
  return LANDING_SLOTS.find((slot) => slot.id === slotId);
}

export function getSectionSlots(sectionId: SectionId): ImageSlot[] {
  return LANDING_SLOTS.filter((slot) => slot.section === sectionId);
}

export function matchFileToSlot(fileName: string): ImageSlot | null;
export function matchFileToSlot<T extends { id: string }>(
  fileName: string,
  slots: readonly T[]
): T | null;
export function matchFileToSlot<T extends { id: string }>(
  fileName: string,
  slots: readonly T[] = LANDING_SLOTS as unknown as readonly T[]
): T | null {
  const baseName =
    fileName
      .trim()
      .split(/[\\/]/)
      .pop()
      ?.replace(/\.[^.]+$/, "")
      .toLowerCase() ?? "";

  if (!baseName) return null;

  return slots.find((slot) => slot.id.toLowerCase() === baseName) ?? null;
}

export function countBySection(
  images: Record<string, string | undefined>,
  slots: readonly ImageSlot[] = LANDING_SLOTS
): SectionCounts {
  const counts = Object.fromEntries(
    LANDING_SECTIONS.map((section) => [section.id, { done: 0, total: 0 }])
  ) as SectionCounts;

  for (const slot of slots) {
    const section = counts[slot.section];
    if (!section) continue;
    section.total += 1;
    if (images[slot.id]) section.done += 1;
  }

  return counts;
}

export function getSlotMeta(slotId: string): SlotMeta | null {
  const slot = getSlotById(slotId);
  if (!slot) return null;

  const size = SECTION_SIZES[slot.section];
  let shownAs: string;

  if (slot.section === "carousel") {
    const index = getSectionSlots("carousel").findIndex((item) => item.id === slot.id);
    shownAs = `New arrivals carousel, arrival ${index + 1}`;
  } else if (slot.section === "artOfShoe") {
    shownAs = "Art of the shoe";
  } else if (slot.section === "categories") {
    shownAs = `Category photo, ${slot.label}`;
  } else {
    shownAs = "Craftsmanship";
  }

  return {
    slotId: slot.id,
    width: size.width,
    height: size.height,
    ratio: size.ratio,
    size: `${size.width}x${size.height}`,
    recommended: `${size.width} × ${size.height} px (${size.ratio})`,
    shownAs,
  };
}

export function validateImageFile(file: { type: string; size: number }, options?: { allowVideo?: boolean }): string | null {
  const allowVideo = options?.allowVideo ?? false;
  const allowed: readonly string[] = allowVideo ? ALLOWED_MEDIA_TYPES : ALLOWED_IMAGE_TYPES;
  if (!allowed.includes(file.type)) {
    return allowVideo
      ? "Invalid file type. Use JPG, PNG, WebP, AVIF, MP4 or WebM."
      : "Invalid file type. Use JPG, PNG, WebP or AVIF.";
  }
  const max = file.type.startsWith("video/") ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
  if (file.size > max) {
    return file.type.startsWith("video/")
      ? "Video too large. Maximum size: 50MB."
      : "Image too large. Maximum size: 10MB.";
  }
  return null;
}