import { getSlotById } from "@/lib/landing-images";

const CLOUDINARY_UPLOAD_BASE = "https://res.cloudinary.com/dzrsbjdma/image/upload/";

export function slotImage(slotId: string): string {
  const slot = getSlotById(slotId);
  return slot ? `${CLOUDINARY_UPLOAD_BASE}${slot.target}` : "";
}

export interface LandingLookContent {
  image: string;
  altKey: string;
  handle: string;
  href: string;
}

export interface LandingCategoryContent {
  id: string;
  image: string;
  labelKey: string;
  altKey: string;
  href: string;
}

export interface LandingPromiseContent {
  image: string;
  altKey: string;
}

export const LANDING_LOOK_CONTENT: LandingLookContent = {
  image: slotImage("art-of-shoe"),
  altKey: "artOfShoe.alt",
  handle: "",
  href: "/shop",
};

export const LANDING_CATEGORIES: LandingCategoryContent[] = [
  {
    id: "tuxedo",
    image: slotImage("category-tuxedo"),
    labelKey: "categories.tuxedo",
    altKey: "categories.tuxedoAlt",
    href: "/shop?category=tuxedo",
  },
  {
    id: "moccasin",
    image: slotImage("category-moccasin"),
    labelKey: "categories.moccasin",
    altKey: "categories.moccasinAlt",
    href: "/shop?category=moccasin",
  },
  {
    id: "accessories",
    image: slotImage("category-accessories"),
    labelKey: "categories.accessories",
    altKey: "categories.accessoriesAlt",
    href: "/shop?category=accessories",
  },
];

export const LANDING_PROMISE_CONTENT: LandingPromiseContent = {
  image: slotImage("craft-poster"),
  altKey: "craft.title",
};
