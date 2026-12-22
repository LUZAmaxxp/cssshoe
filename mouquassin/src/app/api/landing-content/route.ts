import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db";
import LandingContent from "@/models/LandingContent";
import { requireAdmin } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

const ALLOWED_KEYS = new Set([
  "newArrivals.eyebrow","newArrivals.title","newArrivals.cta",
  "artOfShoe.subtitle","artOfShoe.title","artOfShoe.body","artOfShoe.cta",
  "categories.title","categories.tuxedo","categories.moccasin","categories.accessories",
  "craft.title","craft.body","craft.cta",
]);
const LOCALES = ["en", "ar", "fr"] as const;
type LocaleKey = typeof LOCALES[number];
type LocalizedValue = Partial<Record<LocaleKey, string>>;

function normalizeValue(v: unknown): LocalizedValue | undefined {
  if (typeof v === "string") {
    const t = v.trim().slice(0, 500);
    return t ? { en: t } : undefined;
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const out: LocalizedValue = {};
  for (const locale of LOCALES) {
    const raw = (v as Record<string, unknown>)[locale];
    if (typeof raw === "string") {
      const t = raw.trim().slice(0, 500);
      if (t) out[locale] = t;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const doc = await LandingContent.findOne({ key: "main" }).lean();
    const data = (doc?.data && typeof doc.data === "object") ? doc.data as Record<string, unknown> : {};
    const safe: Record<string, LocalizedValue> = {};
    for (const [k, v] of Object.entries(data)) {
      if (!ALLOWED_KEYS.has(k)) continue;
      const n = normalizeValue(v);
      if (n) safe[k] = n;
    }
    return NextResponse.json({ data: safe }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    console.error("Failed to fetch landing content:", error);
    return NextResponse.json({ error: "Failed to fetch landing content" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const body = await request.json().catch(() => null);
    const input = body && typeof body === "object" ? (body as { data?: unknown }).data : undefined;
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }
    const existing = await LandingContent.findOne({ key: "main" }).lean();
    const prevRaw = (existing?.data && typeof existing.data === "object") ? existing.data as Record<string, unknown> : {};
    const merged: Record<string, LocalizedValue> = {};
    for (const [k, v] of Object.entries(prevRaw)) {
      if (!ALLOWED_KEYS.has(k)) continue;
      const n = normalizeValue(v);
      if (n) merged[k] = n;
    }
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (!ALLOWED_KEYS.has(k)) continue;
      const n = normalizeValue(v);
      if (n) merged[k] = n;
      else delete merged[k]; // empty clears
    }
    await LandingContent.findOneAndUpdate(
      { key: "main" },
      { $set: { key: "main", data: merged } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to save landing content:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Failed to save landing content", detail: process.env.NODE_ENV !== "production" ? message : undefined }, { status: 500 });
  }
}
