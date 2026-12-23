import { createHmac, timingSafeEqual } from "crypto";

function getSecret(): string | null {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || null;
}

export function makeReviewToken(orderId: string, productId: string): string | null {
  const secret = getSecret();
  if (!secret) return null;
  const payload = `${orderId}:${productId}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return Buffer.from(JSON.stringify({ o: orderId, p: productId, s: sig })).toString("base64url");
}

export function verifyReviewToken(token: string): { orderId: string; productId: string } | null {
  const secret = getSecret();
  if (!secret) return null;
  try {
    const parsed = JSON.parse(Buffer.from(token, "base64url").toString("utf8")) as { o?: string; p?: string; s?: string };
    if (!parsed?.o || !parsed?.p || !parsed?.s) return null;
    const payload = `${parsed.o}:${parsed.p}`;
    const expected = createHmac("sha256", secret).update(payload).digest("base64url");
    const a = Buffer.from(parsed.s);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return null;
    if (!timingSafeEqual(a, b)) return null;
    return { orderId: parsed.o, productId: parsed.p };
  } catch {
    return null;
  }
}
