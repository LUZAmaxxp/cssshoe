import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth } = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/lib/auth", () => ({ auth }));

import { requireAdmin } from "@/lib/api-auth";

describe("requireAdmin", () => {
  beforeEach(() => {
    auth.mockReset();
  });

  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const res = await requireAdmin();
    expect(res).not.toBeNull();
    expect(res!.status).toBe(401);
    expect(await res!.json()).toEqual({ error: "Authentication required" });
  });

  it("returns 403 for a signed-in customer without a staff role", async () => {
    auth.mockResolvedValue({ user: { role: "customer" } });
    const res = await requireAdmin();
    expect(res).not.toBeNull();
    expect(res!.status).toBe(403);
    expect(await res!.json()).toEqual({ error: "Forbidden" });
  });

  it("returns 403 when the session has no role", async () => {
    auth.mockResolvedValue({ user: {} });
    const res = await requireAdmin();
    expect(res).not.toBeNull();
    expect(res!.status).toBe(403);
  });

  it("allows the owner role", async () => {
    auth.mockResolvedValue({ user: { role: "owner" } });
    expect(await requireAdmin()).toBeNull();
  });

  it("allows the staff role", async () => {
    auth.mockResolvedValue({ user: { role: "staff" } });
    expect(await requireAdmin()).toBeNull();
  });
});
