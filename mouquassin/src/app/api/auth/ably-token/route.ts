import { NextRequest, NextResponse } from "next/server";
import { getAblyRest } from "@/lib/ably-server";
import { auth } from "@/lib/auth";
import { ownsConversationVerified } from "@/lib/api-auth";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import type { capabilityOp } from "ably";

function isValidConversationId(value: unknown): value is string {
  return typeof value === "string" && /^conv_cust_[a-z0-9_]+$/i.test(value) && value.length <= 120;
}

async function issueToken(request: NextRequest, conversationId: unknown) {
  const ip = getClientIp(request);
  const result = await rateLimiters.api(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 60) }
    );
  }

  if (!isValidConversationId(conversationId)) {
    return NextResponse.json(
      { error: "A valid conversationId is required" },
      { status: 400 }
    );
  }

  const session = await auth();
  const userRole = (session?.user as Record<string, unknown>)?.role;
  const userId = (session?.user as Record<string, unknown>)?.id as string | undefined;
  const isAdmin = userRole === "owner" || userRole === "staff";

  if (!isAdmin && !(await ownsConversationVerified(request, conversationId))) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const ably = getAblyRest();
  const clientId = isAdmin && userId ? `admin:${userId}` : `customer:${conversationId}`;
  const perms: capabilityOp[] = ["subscribe", "publish", "presence"];
  const capability: { [key: string]: capabilityOp[] } = isAdmin
    ? { "conversation:*": perms }
    : { [`conversation:${conversationId}`]: perms };

  const tokenRequest = await ably.auth.createTokenRequest({
    clientId,
    capability,
  });

  return NextResponse.json(tokenRequest);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    return await issueToken(request, searchParams.get("conversationId"));
  } catch (error) {
    console.error("[ably-token] Failed to create token request:", error);
    return NextResponse.json({ error: "Failed to create Ably token" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const conversationId = body && typeof body === "object" ? (body as { conversationId?: unknown }).conversationId : undefined;
    return await issueToken(request, conversationId);
  } catch (error) {
    console.error("[ably-token] Failed to create token request:", error);
    return NextResponse.json({ error: "Failed to create Ably token" }, { status: 500 });
  }
}
