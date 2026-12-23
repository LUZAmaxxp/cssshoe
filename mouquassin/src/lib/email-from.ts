const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+$/;

/**
 * Returns a valid Resend `from` value.
 * Tolerates common copy/paste mistakes in env vars, e.g. "orders@lyzane.ma)"
 * or "Lyzane <orders@lyzane.ma>".
 */
export function getResendFromEmail(): string {
  const fallback = "orders@lyzane.com";
  const raw = (process.env.RESEND_FROM_EMAIL || "").trim();
  if (!raw) return fallback;

  // Prefer an explicit display-name form: Name <email>
  const angle = raw.match(/<([^<>]+)>/);
  if (angle) {
    const email = angle[1].trim().replace(/^[()"'`]+|[()"'`]+$/g, "");
    if (EMAIL_RE.test(email)) return `${raw.slice(0, raw.indexOf("<")).trim()} <${email}>`.trim();
  }

  // Otherwise strip surrounding wrappers/punctuation pasted with the address.
  const cleaned = raw.replace(/^[\s"'`(]+|[\s"'`)]+$/g, "");
  if (EMAIL_RE.test(cleaned)) return cleaned;

  // Last resort: pull the first email-looking token out of the string.
  const match = raw.match(/[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/);
  if (match && EMAIL_RE.test(match[0])) return match[0];

  return fallback;
}
