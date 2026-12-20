"use client";

import { useEffect, useRef } from "react";
import { trackMetaEvent } from "@/lib/meta-pixel";

interface PurchaseTrackerProps {
  orderId: string;
  value: number;
  contentIds: string[];
  numItems: number;
}

/**
 * Order ids already reported this session. `sessionStorage` rather than a ref
 * because a ref dies with the component: navigating away from the
 * confirmation page and back (browser back, a bookmark, a refresh) would
 * remount and count the same order as a second purchase, inflating reported
 * revenue in Events Manager.
 */
const REPORTED_KEY = "lyzane-meta-purchases";

function readReported(): Set<string> {
  try {
    const raw = sessionStorage.getItem(REPORTED_KEY);
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set<string>();
  }
}

function markReported(orderId: string): void {
  try {
    const seen = readReported();
    seen.add(orderId);
    sessionStorage.setItem(REPORTED_KEY, JSON.stringify([...seen]));
  } catch {
    // Storage unavailable (private mode) — the in-memory ref below still
    // prevents duplicates for as long as the page lives.
  }
}

/**
 * Meta `Purchase` — the event ad optimisation actually learns from.
 *
 * Lives in its own client component because the order-confirmation page is a
 * server component (it reads the order straight from Mongo) and `fbq` only
 * exists in the browser. Guarded twice: a ref for re-renders and StrictMode's
 * double-invoked effects, `sessionStorage` for navigations back to the same
 * confirmation page.
 */
export function PurchaseTracker({
  orderId,
  value,
  contentIds,
  numItems,
}: PurchaseTrackerProps) {
  const firedFor = useRef<string | null>(null);

  useEffect(() => {
    if (firedFor.current === orderId) return;
    firedFor.current = orderId;

    if (readReported().has(orderId)) return;
    markReported(orderId);

    trackMetaEvent("Purchase", {
      value,
      currency: "MAD",
      content_ids: contentIds,
      content_type: "product",
      num_items: numItems,
      order_id: orderId,
    });
  }, [orderId, value, contentIds, numItems]);

  return null;
}
