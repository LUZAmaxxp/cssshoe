"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  META_PIXEL_ID,
  metaPixelEnabled,
  trackMetaEvent,
} from "@/lib/meta-pixel";

/**
 * Meta Pixel loader + SPA page tracking.
 *
 * Meta's snippet alone only reports the *first* page a visitor sees: this is
 * a Next.js App Router app, so moving `/shop → /checkout → /order/x` never
 * reloads the document and `fbq('track','PageView')` would fire exactly once
 * for the whole session. The `usePathname` effect below closes that gap —
 * one PageView per distinct route, deduped by a ref.
 *
 * The `<noscript>` fallback lives here rather than in the root layout so it
 * inherits the same `/admin` guard: an image request is still a Facebook
 * request, and we promised the admin app stays clean.
 */
export function MetaPixel() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  const isAdmin = pathname?.startsWith("/admin") ?? false;
  const enabled = metaPixelEnabled && !isAdmin;

  useEffect(() => {
    if (!enabled) return;
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    trackMetaEvent("PageView");
  }, [enabled, pathname]);

  if (!enabled) return null;

  // Meta's own snippet, verbatim, minus the trailing PageView — the effect
  // above owns page reporting so it can't double-count the initial view.
  const snippet = `
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', ${JSON.stringify(META_PIXEL_ID)});
`.trim();

  return (
    <>
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: snippet }}
      />
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element -- deliberate
            1×1 tracking pixel: next/image would route it through the image
            optimizer and facebook.com is not an allowed remote pattern. It is
            invisible, non-JS only, and carries no LCP or bandwidth cost. */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
