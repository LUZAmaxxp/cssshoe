"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Payload = {
  type: "page_view" | "page_duration";
  path: string;
  referrerHost?: string;
  durationMs?: number;
  title?: string;
};

function send(payload: Payload) {
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/track", blob)) return;
    }
  } catch {
    // fall through
  }
  void fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

function getReferrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const url = new URL(document.referrer);
    if (url.host === window.location.host) return undefined;
    return url.host || undefined;
  } catch {
    return undefined;
  }
}

export function SiteTracker() {
  const pathname = usePathname();
  const current = useRef<{ path: string; startedAt: number } | null>(null);
  const lastViewedPath = useRef<string | null>(null);
  const referrerHost = useRef<string | undefined>(undefined);

  useEffect(() => {
    referrerHost.current = getReferrerHost();
  }, []);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin")) return;

    const now = Date.now();

    // flush duration for previous path
    if (current.current && current.current.path !== pathname) {
      const durationMs = now - current.current.startedAt;
      if (durationMs >= 1000) {
        send({ type: "page_duration", path: current.current.path, durationMs });
      }
    }

    // track page view (dedupe same path in strict mode remounts)
    if (lastViewedPath.current !== pathname) {
      send({
        type: "page_view",
        path: pathname,
        referrerHost: referrerHost.current,
        title: typeof document !== "undefined" ? document.title.slice(0, 120) : undefined,
      });
      lastViewedPath.current = pathname;
      // only keep first external referrer for the session
      referrerHost.current = undefined;
    }

    current.current = { path: pathname, startedAt: now };
  }, [pathname]);

  useEffect(() => {
    const flush = () => {
      const cur = current.current;
      if (!cur || cur.path.startsWith("/admin")) return;
      const durationMs = Date.now() - cur.startedAt;
      if (durationMs < 1000) return;
      send({ type: "page_duration", path: cur.path, durationMs });
      // reset start to avoid double-counting if page becomes visible again
      current.current = { path: cur.path, startedAt: Date.now() };
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const onPageHide = () => flush();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
