import { beforeEach, describe, expect, it, vi } from "vitest";

const { unstableCacheMock, revalidateTagMock } = vi.hoisted(() => ({
  unstableCacheMock: vi.fn(),
  revalidateTagMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  unstable_cache: unstableCacheMock,
  revalidateTag: revalidateTagMock,
}));

import { cached, invalidate } from "@/lib/cache";

beforeEach(() => {
  vi.clearAllMocks();
  // Default: passthrough (real caching is Next's job — we test the wiring).
  unstableCacheMock.mockImplementation(
    (fn: (...args: unknown[]) => Promise<unknown>) => fn
  );
});

describe("cache (Next Data Cache wiring)", () => {
  it("wraps the loader with the full key, prefix tag, and TTL in seconds", async () => {
    const fn = vi.fn().mockResolvedValue("v");
    expect(await cached("products:shop:asc:{}", 60_000, fn)).toBe("v");
    expect(unstableCacheMock).toHaveBeenCalledWith(fn, ["products:shop:asc:{}"], {
      tags: ["products"],
      revalidate: 60,
    });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("rounds TTL up to whole seconds and clamps to ≥1", async () => {
    await cached("products:a", 300_000, () => Promise.resolve(1));
    await cached("products:b", 1_500, () => Promise.resolve(1));
    await cached("products:c", 0, () => Promise.resolve(1));
    expect(unstableCacheMock.mock.calls[0][2].revalidate).toBe(300);
    expect(unstableCacheMock.mock.calls[1][2].revalidate).toBe(2);
    expect(unstableCacheMock.mock.calls[2][2].revalidate).toBe(1);
  });

  it("shares one tag across every products:* key", async () => {
    await cached("products:slug:shoe", 60_000, () => Promise.resolve(1));
    await cached("products:api:page=2", 60_000, () => Promise.resolve(2));
    await cached("products:filters", 300_000, () => Promise.resolve(3));
    for (const call of unstableCacheMock.mock.calls) {
      expect(call[2].tags).toEqual(["products"]);
    }
  });

  it("propagates loader errors (never masks a failed read)", async () => {
    await expect(
      cached("products:x", 1_000, () => Promise.reject(new Error("boom")))
    ).rejects.toThrow("boom");
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("invalidate expires the prefix tag immediately", () => {
    invalidate("products:");
    expect(revalidateTagMock).toHaveBeenCalledWith("products", { expire: 0 });
  });

  it("invalidate maps 'products:slug:abc' style prefixes to the same tag", () => {
    invalidate("products:slug:");
    expect(revalidateTagMock).toHaveBeenCalledWith("products", { expire: 0 });
  });
});
