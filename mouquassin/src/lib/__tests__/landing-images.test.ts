import { describe, expect, it } from "vitest";
import {
  LANDING_SLOTS,
  countBySection,
  getSlotMeta,
  matchFileToSlot,
  validateImageFile,
} from "@/lib/landing-images";

describe("matchFileToSlot", () => {
  it("matches an exact slot id", () => {
    expect(matchFileToSlot("arrivals-04", LANDING_SLOTS)?.id).toBe("arrivals-04");
  });

  it("matches case-insensitively", () => {
    expect(matchFileToSlot("ARRIVALS-04", LANDING_SLOTS)?.id).toBe("arrivals-04");
    expect(matchFileToSlot("Category-Moccasin.WEBP", LANDING_SLOTS)?.id).toBe("category-moccasin");
  });

  it("matches names with an extension", () => {
    expect(matchFileToSlot("arrivals-01.jpg", LANDING_SLOTS)?.id).toBe("arrivals-01");
    expect(matchFileToSlot("art-of-shoe.png", LANDING_SLOTS)?.id).toBe("art-of-shoe");
    expect(matchFileToSlot("craft-poster.avif", LANDING_SLOTS)?.id).toBe("craft-poster");
  });

  it("returns null for unmatched names", () => {
    expect(matchFileToSlot("hero.jpg", LANDING_SLOTS)).toBeNull();
    expect(matchFileToSlot("arrivals-4.jpg", LANDING_SLOTS)).toBeNull();
    expect(matchFileToSlot("", LANDING_SLOTS)).toBeNull();
  });
});

describe("countBySection", () => {
  it("starts with zero counts for every section", () => {
    expect(countBySection({}, LANDING_SLOTS)).toEqual({
      carousel: { done: 0, total: 5 },
      artOfShoe: { done: 0, total: 1 },
      categories: { done: 0, total: 3 },
      craft: { done: 0, total: 1 },
    });
  });

  it("counts partially filled sections", () => {
    const counts = countBySection(
      {
        "arrivals-01": "https://example.com/1.jpg",
        "arrivals-03": "https://example.com/3.jpg",
        "category-tuxedo": "https://example.com/tuxedo.jpg",
      },
      LANDING_SLOTS
    );

    expect(counts.carousel).toEqual({ done: 2, total: 5 });
    expect(counts.artOfShoe).toEqual({ done: 0, total: 1 });
    expect(counts.categories).toEqual({ done: 1, total: 3 });
    expect(counts.craft).toEqual({ done: 0, total: 1 });
  });

  it("counts complete sections and ignores empty values", () => {
    const images = Object.fromEntries(
      LANDING_SLOTS.map((slot) => [slot.id, `https://example.com/${slot.id}.jpg`])
    );
    images["art-of-shoe"] = "";

    const counts = countBySection(images, LANDING_SLOTS);
    expect(counts.carousel).toEqual({ done: 5, total: 5 });
    expect(counts.artOfShoe).toEqual({ done: 0, total: 1 });
    expect(counts.categories).toEqual({ done: 3, total: 3 });
    expect(counts.craft).toEqual({ done: 1, total: 1 });
  });
});

describe("getSlotMeta", () => {
  it("returns recommended sizes, ratios and placement text", () => {
    expect(getSlotMeta("arrivals-01")).toMatchObject({
      width: 1200,
      height: 1600,
      ratio: "3:4",
      size: "1200x1600",
      shownAs: "New arrivals carousel, arrival 1",
    });
    expect(getSlotMeta("art-of-shoe")).toMatchObject({
      width: 1200,
      height: 1500,
      ratio: "4:5",
      shownAs: "Art of the shoe",
    });
    expect(getSlotMeta("category-moccasin")).toMatchObject({
      width: 1200,
      height: 1600,
      ratio: "3:4",
      shownAs: "Category photo, Moccasin",
    });
    expect(getSlotMeta("craft-poster")).toMatchObject({
      width: 1600,
      height: 1067,
      ratio: "3:2",
      shownAs: "Craftsmanship",
    });
  });

  it("returns null for an unknown slot", () => {
    expect(getSlotMeta("missing-slot")).toBeNull();
  });
});

describe("validateImageFile", () => {
  it("accepts the upload route image types under the size limit", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 1024 })).toBeNull();
    expect(validateImageFile({ type: "image/avif", size: 10 * 1024 * 1024 })).toBeNull();
  });

  it("rejects unsupported types and oversized files", () => {
    expect(validateImageFile({ type: "image/gif", size: 1024 })).toMatch(/Invalid file type/);
    expect(validateImageFile({ type: "image/png", size: 10 * 1024 * 1024 + 1 })).toMatch(
      /Maximum size: 10MB/
    );
  });
});
