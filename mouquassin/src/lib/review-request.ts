import { Resend } from "resend";
import { makeReviewToken } from "@/lib/review-token";
import { sendNtfyMessage } from "@/lib/notify";
import { getResendFromEmail } from "@/lib/email-from";

let resendClient: Resend | null = null;
function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!resendClient) resendClient = new Resend(key);
  return resendClient;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface ReviewLink {
  productId: string;
  name: string;
  url: string;
  path: string;
}

export function buildReviewLinksForOrder(order: { _id: unknown; items: Array<{ productId?: string; name?: string }> }): ReviewLink[] {
  const base = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  const seen = new Set<string>();
  const links: ReviewLink[] = [];
  for (const item of order.items || []) {
    const productId = String(item.productId || "");
    if (!productId || seen.has(productId)) continue;
    seen.add(productId);
    const token = makeReviewToken(String(order._id), productId);
    if (!token) continue;
    const path = `/review?token=${encodeURIComponent(token)}`;
    links.push({ productId, name: String(item.name || "Product"), path, url: base ? `${base}${path}` : path });
  }
  return links;
}

export function buildWhatsAppReviewMessage(customerName: string, links: ReviewLink[]): string {
  const firstName = (customerName || "").trim().split(/\s+/)[0] || "";
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const lines = [
    greeting,
    "Merci pour votre commande Lyzane. Si vous avez un moment, votre avis nous aiderait beaucoup :",
    ...links.map((l) => `- ${l.name}: ${l.url}`),
    "Merci !",
  ];
  return lines.join("\n");
}

export async function sendReviewRequestEmailIfPossible(data: { email?: string; customerName: string; links: ReviewLink[] }) {
  const resend = getResend();
  if (!resend || !data.email || !data.links.length) return { emailed: false, reason: "missing_email_or_resend" as const };

  const fromEmail = getResendFromEmail();
  const rows = data.links
    .map(
      (l) => `
      <tr><td style="padding:12px 0;border-bottom:1px solid #eee;">
        <p style="margin:0 0 8px 0;color:#333;font-size:14px;">${escapeHtml(l.name)}</p>
        <a href="${escapeHtml(l.url)}" style="display:inline-block;background:#722f37;color:#fff;text-decoration:none;padding:10px 16px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;">Leave a review</a>
      </td></tr>`
    )
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 20px;"><tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="background:#1a1a1a;padding:28px 40px;text-align:center;"><h1 style="margin:0;color:#b5985a;font-size:28px;letter-spacing:0.25em;">LYZANE</h1></td></tr>
        <tr><td style="padding:32px 40px;">
          <h2 style="margin:0 0 10px 0;color:#1a1a1a;font-size:22px;">How was your order?</h2>
          <p style="margin:0 0 20px 0;color:#666;font-size:14px;line-height:1.6;">Thank you ${escapeHtml(data.customerName)}. If you have a moment, your review helps other customers.</p>
          <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
        </td></tr>
      </table>
    </td></tr></table>
  </body></html>`;

  try {
    await resend.emails.send({ from: fromEmail, to: data.email, subject: "How was your Lyzane order?", html });
    return { emailed: true as const };
  } catch (error) {
    console.error("Failed to send review request email:", error);
    return { emailed: false as const, reason: "send_failed" as const };
  }
}

export async function sendReviewRequestNtfy(data: { orderId: string; customerName: string; phone: string; links: ReviewLink[]; emailed: boolean }) {
  const linkLines = data.links.map((l) => `${l.name}: ${l.url}`).join("\n");
  const title = `Review request ready - ${data.customerName || "Customer"}`;
  const body = [
    `Order: ${data.orderId}`,
    data.phone ? `Phone: ${data.phone}` : null,
    data.emailed ? "Email: sent" : "Email: not sent",
    "",
    linkLines,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    await sendNtfyMessage({
      title,
      message: body,
      priority: "high",
      tags: "star,speech_balloon",
      topic: process.env.NTFY_ORDER_TOPIC?.trim() || process.env.NTFY_TOPIC,
    });
  } catch (error) {
    console.error("Failed to send review request ntfy:", error);
  }
}
