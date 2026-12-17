import { describe, expect, it } from "vitest";
import {
  applyOosVisibility,
  buildProductFilter,
  escapeRegex,
  resolveSort,
} from "@/lib/product-filter";

describe("escapeRegex", () => {
  it("escapes regex metacharacters", () => {
    expect(escapeRegex("a.b*c+d?")).toBe("a\\.b\\*c\\+d\\?");
    expect(escapeRegex("price (usd)")).toBe("price \\(usd\\)");
  });
});

describe("buildProductFilter", () => {
  it("always excludes archived products", () => {
    expect(buildProductFilter({})).toEqual({ isArchived: false });
  });

  it("applies category and size", () => {
    const filter = buildProductFilter({ category: "Loafers", size: "42" });
    expect(filter).toMatchObject({
      isArchived: false,
      category: "Loafers",
      sizes: "42",
    });
  });

  it("builds a case-insensitive escaped search across name and category", () => {
    const filter = buildProductFilter({ search: "  moc.assin " });
    expect(filter.$or).toEqual([
      { name: { $regex: "moc\\.assin", $options: "i" } },
      { category: { $regex: "moc\\.assin", $options: "i" } },
    ]);
  });

  it("ignores blank search", () => {
    const filter = buildProductFilter({ search: "   " });
    expect(filter.$or).toBeUndefined();
  });

  it("applies price bounds", () => {
    expect(buildProductFilter({ minPrice: "100", maxPrice: "500" })).toMatchObject({
      price: { $gte: 100, $lte: 500 },
    });
    expect(buildProductFilter({ minPrice: "100" })).toMatchObject({
      price: { $gte: 100 },
    });
    expect(buildProductFilter({ minPrice: "abc" }).price).toBeUndefined();
  });

  it("adds the sold-out visibility expression only when hideOos is set", () => {
    expect(buildProductFilter({}).$expr).toBeUndefined();
    const filter = buildProductFilter({ hideOos: true });
    expect(filter.$expr).toBeDefined();
    const expr = filter.$expr as { $or: unknown[] };
    expect(expr.$or).toHaveLength(3);
  });
});

describe("applyOosVisibility", () => {
  it("keeps untracked products (missing stock) visible", () => {
    const filter: Record<string, unknown> = { isArchived: false };
    applyOosVisibility(filter);
    const expr = filter.$expr as { $or: Array<Record<string, unknown>> };
    expect(expr.$or[0]).toEqual({ $eq: [{ $type: "$stock" }, "missing"] });
  });

  it("keeps size-less products visible", () => {
    const filter: Record<string, unknown> = {};
    applyOosVisibility(filter);
    const expr = filter.$expr as { $or: Array<Record<string, unknown>> };
    expect(expr.$or[1]).toEqual({ $eq: [{ $size: { $ifNull: ["$sizes", []] } }, 0] });
  });

  it("requires at least one positive stock value otherwise", () => {
    const filter: Record<string, unknown> = {};
    applyOosVisibility(filter);
    const expr = filter.$expr as { $or: Array<Record<string, unknown>> };
    const third = expr.$or[2] as { $gt: [Record<string, unknown>, number] };
    expect(third.$gt[1]).toBe(0);
    expect(third.$gt[0]).toHaveProperty("$max");
  });
});

describe("resolveSort", () => {
  it("defaults to newest", () => {
    expect(resolveSort()).toEqual({ createdAt: -1 });
    expect(resolveSort("unknown")).toEqual({ createdAt: -1 });
    expect(resolveSort(null)).toEqual({ createdAt: -1 });
  });

  it("resolves known sorts", () => {
    expect(resolveSort("price-asc")).toEqual({ price: 1 });
    expect(resolveSort("price-desc")).toEqual({ price: -1 });
    expect(resolveSort("newest")).toEqual({ createdAt: -1 });
  });
});
