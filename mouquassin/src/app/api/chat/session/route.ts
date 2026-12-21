import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { connectToDatabase } from "@/lib/db";
import ChatSession from "@/models/ChatSession";
import { getChatCustomerId, makeSignedChatCustomerId } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";

function makeCustomerId() {
  return `cust_${Date.now().toString(36)}_${randomBytes(12).toString("hex")}`;
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  };
}

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = await rateLimiters.api(ip);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: getRateLimitHeaders(rl, 60) });
    }

    await connectToDatabase();
    const existing = getChatCustomerId(request);
    let customerId = existing;

    if (customerId) {
      const found = await ChatSession.findOne({ customerId }).select("_id").lean();
      if (!found) customerId = null;
    }

    if (!customerId) {
      customerId = makeCustomerId();
      await ChatSession.create({ customerId, lastSeenAt: new Date() });
    } else {
      await ChatSession.updateOne({ customerId }, { $set: { lastSeenAt: new Date() } });
    }

    const res = NextResponse.json({ customerId });
    // Always (re)set as signed HttpOnly cookie to upgrade legacy/unsigned cookies.
    res.cookies.set("chat_customer_id", makeSignedChatCustomerId(customerId), cookieOptions());
    return res;
  } catch (error) {
    console.error("Failed to create chat session:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: "Failed to create chat session", detail: process.env.NODE_ENV !== "production" ? message : undefined }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
