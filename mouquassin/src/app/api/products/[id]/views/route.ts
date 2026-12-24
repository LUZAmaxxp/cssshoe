import { NextRequest, NextResponse } from "next/server";
import { fetchProductViews } from "@/lib/shop-data";
import { getClientIp, getRateLimitHeaders, rateLimiters } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(request);
  const result = await rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  const { id } = await params;
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const views = await fetchProductViews(id);
  return NextResponse.json(
    { viewsLastHour: views.viewsLastHour },
    { headers: { "Cache-Control": "no-store" } }
  );
}
