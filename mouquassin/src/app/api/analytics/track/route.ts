import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import AnalyticsEvent from "@/models/AnalyticsEvent";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

const ALLOWED = new Set(["page_view", "page_duration"]);

function cleanString(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  if (!v) return undefined;
  return v.slice(0, max);
}

function cleanNumber(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const result = await rateLimiters.api(`analytics-track:${ip}`);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const type = cleanString(data.type, 40);
  if (!type || !ALLOWED.has(type)) {
    return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
  }
  const eventType = type as "page_view" | "page_duration";

  const path = cleanString(data.path, 200);
  if (!path || !path.startsWith("/")) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }
  // never track admin pages
  if (path.startsWith("/admin")) {
    return NextResponse.json({ ok: true });
  }

  const referrerHost = cleanString(data.referrerHost, 120);
  const durationMs = cleanNumber(data.durationMs, 0, 30 * 60 * 1000); // cap 30 min
  const title = cleanString(data.title, 120);

  try {
    await connectToDatabase();
    await AnalyticsEvent.create({
      type: eventType,
      meta: {
        path,
        ...(referrerHost ? { referrerHost } : {}),
        ...(typeof durationMs === "number" ? { durationMs } : {}),
        ...(title ? { title } : {}),
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to track analytics event:", error);
    return NextResponse.json({ error: "Failed to track event" }, { status: 500 });
  }
}
