/**
 * Meta (Facebook) Pixel — typed wrapper.
 *
 * The raw snippet Meta hands out is untyped globals. This module keeps every
 * `fbq` call in one place so pages can report events without casting, and so
 * the whole thing degrades to a no-op when the ID is absent (local dev,
 * tests, a deployment that never set the env var).
 *
 * `NEXT_PUBLIC_*` is inlined at build time, which is what we want: the pixel
 * is public by nature — it ships to the browser either way.
 */

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

/** Events this app reports. Extend here, not at the call sites. */
export type MetaEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase"
  | "Search";

export interface MetaEventParams {
  content_ids?: string[];
  content_type?: string;
  content_name?: string;
  num_items?: number;
  value?: number;
  currency?: string;
  order_id?: string;
  search_string?: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** True once the pixel is allowed to report (ID configured). */
export const metaPixelEnabled = Boolean(META_PIXEL_ID);

/**
 * Calls made before Meta's script has executed. `afterInteractive` means the
 * loader can land *after* React's first effect, and `fbq` does not exist yet
 * — dropping those calls would silently lose the very first PageView (and the
 * ViewContent that fires with it). They are replayed the moment `fbq` shows
 * up, exactly once.
 */
const pending: Array<{ event: MetaEvent; params?: MetaEventParams }> = [];
const MAX_FLUSH_ATTEMPTS = 200; // 200 × 50ms = 10s, then give up quietly
let flushTimer: ReturnType<typeof setInterval> | null = null;
let flushAttempts = 0;

function emit(event: MetaEvent, params?: MetaEventParams): void {
  const fbq = window.fbq;
  if (!fbq) return;
  if (params) fbq("track", event, params);
  else fbq("track", event);
}

function startFlushLoop(): void {
  if (flushTimer !== null) return;
  flushTimer = setInterval(() => {
    if (window.fbq || flushAttempts >= MAX_FLUSH_ATTEMPTS) {
      if (flushTimer !== null) clearInterval(flushTimer);
      flushTimer = null;
      const queued = pending.splice(0);
      if (window.fbq) for (const item of queued) emit(item.event, item.params);
      return;
    }
    flushAttempts += 1;
  }, 50);
}

/**
 * Fire a standard event. Safe to call from any client component: it checks
 * for the pixel at call time, queues the call while Meta's script is still
 * loading, and does nothing at all when tracking is disabled.
 */
export function trackMetaEvent(
  event: MetaEvent,
  params?: MetaEventParams
): void {
  if (!metaPixelEnabled) return;
  if (typeof window === "undefined") return;

  if (window.fbq) {
    emit(event, params);
    return;
  }

  pending.push({ event, params });
  startFlushLoop();
}
