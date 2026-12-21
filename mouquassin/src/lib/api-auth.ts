import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import ChatSession from "@/models/ChatSession";

type SessionUser = { role?: string };

function getChatSecret(): string | null {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || null;
}

function signChatId(id: string): string | null {
  const secret = getChatSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update(id).digest("base64url");
}

export function makeSignedChatCustomerId(id: string): string {
  const sig = signChatId(id);
  return sig ? `${id}.${sig}` : id;
}

function verifySignedChatCustomerId(value: string): string | null {
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (!id.startsWith("cust_")) return null;
  const expected = signChatId(id);
  if (!expected) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return null;
  return timingSafeEqual(a, b) ? id : null;
}

/**
 * Verifies the request has a valid session with an admin role.
 * Returns a NextResponse error to send, or null when authorized.
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
  const role = (session.user as SessionUser).role;
  if (role !== "owner" && role !== "staff") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

/** Reads a cookie value from an incoming Request (route handlers). */
export function getCookieValue(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

/** Anonymous customer identity used by the chat widget (cookie `chat_customer_id`). */
export function getChatCustomerId(request: Request): string | null {
  const raw = getCookieValue(request, "chat_customer_id");
  if (!raw) return null;
  const verified = verifySignedChatCustomerId(raw);
  if (verified) return verified;
  // Legacy unsigned cookie: accept only when AUTH secret is unavailable (dev/misconfig),
  // otherwise force re-issuance through /api/chat/session.
  if (!getChatSecret() && raw.startsWith("cust_")) return raw;
  return null;
}

/** Verifies signed chat cookie and confirms session exists in DB. */
export async function getVerifiedChatCustomerId(request: Request): Promise<string | null> {
  const customerId = getChatCustomerId(request);
  if (!customerId) return null;
  await connectToDatabase();
  const session = await ChatSession.findOne({ customerId }).select("_id").lean();
  return session ? customerId : null;
}

/** True when the request's chat cookie owns the given conversation (`conv_<customerId>`). */
export function ownsConversation(request: Request, conversationId: string): boolean {
  const customerId = getChatCustomerId(request);
  if (!customerId) return false;
  return conversationId === `conv_${customerId}`;
}

export async function ownsConversationVerified(request: Request, conversationId: string): Promise<boolean> {
  const customerId = await getVerifiedChatCustomerId(request);
  if (!customerId) return false;
  return conversationId === `conv_${customerId}`;
}
