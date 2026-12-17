import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

type SessionUser = { role?: string };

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
  const id = getCookieValue(request, "chat_customer_id");
  return id && id.startsWith("cust_") ? id : null;
}

/** True when the request's chat cookie owns the given conversation (`conv_<customerId>`). */
export function ownsConversation(request: Request, conversationId: string): boolean {
  const customerId = getChatCustomerId(request);
  if (!customerId) return false;
  return conversationId === `conv_${customerId}`;
}
