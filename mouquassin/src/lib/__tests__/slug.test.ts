import { beforeEach, describe, expect, it, vi } from "vitest";

const { findOne } = vi.hoisted(() => ({ findOne: vi.fn() }));

vi.mock("@/models/Product", () => ({ default: { findOne } }));

import { generateUniqueSlug, slugify } from "@/lib/slug";

function mockLookup(existingSlugs: string[]) {
  findOne.mockImplementation((filter: { slug: string }) => {
    const chain = {
      select: () => chain,
      lean: () =>
        Promise.resolve(existingSlugs.includes(filter.slug) ? { _id: "x" } : null),
    };
    return chain;
  });
}

describe("slugify", () => {
  it("lowercases and joins words with hyphens", () => {
    expect(slugify("LYZANE Essential - BLACK")).toBe("lyzane-essential-black");
  });

  it("strips accents via NFKD", () => {
    expect(slugify("Café Mocassin")).toBe("cafe-mocassin");
    expect(slugify("Ünïcode Shöes")).toBe("unicode-shoes");
  });

  it("collapses punctuation and trims hyphens", () => {
    expect(slugify("  !!hello?? world!!  ")).toBe("hello-world");
    expect(slugify("---edge---")).toBe("edge");
  });

  it("returns empty string for non-Latin input", () => {
    expect(slugify("حذاء")).toBe("");
  });

  it("caps at 80 characters without trailing hyphen", () => {
    const slug = slugify("a ".repeat(100));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("generateUniqueSlug", () => {
  beforeEach(() => {
    findOne.mockReset();
  });

  it("returns the base slug when free", async () => {
    mockLookup([]);
    expect(await generateUniqueSlug("LYZANE Essential - BLACK")).toBe(
      "lyzane-essential-black"
    );
  });

  it("appends -2 on first collision", async () => {
    mockLookup(["lyzane-essential-black"]);
    expect(await generateUniqueSlug("LYZANE Essential - BLACK")).toBe(
      "lyzane-essential-black-2"
    );
  });

  it("appends -3 on double collision", async () => {
    mockLookup(["lyzane-essential-black", "lyzane-essential-black-2"]);
    expect(await generateUniqueSlug("LYZANE Essential - BLACK")).toBe(
      "lyzane-essential-black-3"
    );
  });

  it("passes excludeId so a rename keeps its own slug", async () => {
    mockLookup([]);
    await generateUniqueSlug("Some Shoe", "64abc0000000000000000001");
    expect(findOne).toHaveBeenCalledWith(
      expect.objectContaining({ slug: "some-shoe", _id: { $ne: "64abc0000000000000000001" } })
    );
  });

  it("falls back to product-<base36> for non-Latin names", async () => {
    mockLookup([]);
    const slug = await generateUniqueSlug("حذاء");
    expect(slug).toMatch(/^product-[a-z0-9]+$/);
  });
});
