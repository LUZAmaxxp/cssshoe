import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db";
import LandingMedia from "@/models/LandingMedia";
import { requireAdmin } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { LANDING_SLOTS } from "@/lib/landing-images";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await rateLimiters.api(ip);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
  }
  try {
    await connectToDatabase();
    const docs = await LandingMedia.find().lean();
    const media: Record<string, { url: string; mediaType: "image" | "video" }> = {};
    for (const doc of docs) {
      if (typeof doc.slotId === "string" && typeof doc.url === "string" && (doc.mediaType === "image" || doc.mediaType === "video")) {
        media[doc.slotId] = { url: doc.url, mediaType: doc.mediaType };
      }
    }
    return NextResponse.json(
      { media },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Failed to fetch landing media:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Failed to fetch landing media", detail: process.env.NODE_ENV !== "production" ? message : undefined }, { status: 500 });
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
    const slotId = body && typeof body === "object" ? (body as { slotId?: unknown }).slotId : undefined;
    const url = body && typeof body === "object" ? (body as { url?: unknown }).url : undefined;
    const mediaType = body && typeof body === "object" ? (body as { mediaType?: unknown }).mediaType : undefined;
    if (typeof slotId !== "string" || !LANDING_SLOTS.some((s) => s.id === slotId)) {
      return NextResponse.json({ error: "Invalid slotId" }, { status: 400 });
    }
    if (typeof url !== "string" || !url.startsWith("https://res.cloudinary.com/")) {
      return NextResponse.json({ error: "Invalid url" }, { status: 400 });
    }
    if (mediaType !== "image" && mediaType !== "video") {
      return NextResponse.json({ error: "Invalid mediaType" }, { status: 400 });
    }
    await LandingMedia.findOneAndUpdate(
      { slotId },
      { $set: { slotId, url, mediaType } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to save landing media:", error);
    return NextResponse.json({ error: "Failed to save landing media" }, { status: 500 });
  }
}
