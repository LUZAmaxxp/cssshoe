import { NextRequest, NextResponse } from "next/server";

const allowedOrigins = [
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  "https://lyzane.ma",
  "https://www.lyzane.ma",
  "https://lyzane.vercel.app",
];

const corsHeaders = {
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  "Access-Control-Max-Age": "86400",
};

/** Exact-origin match only — never suffix/endsWith (blocks notlyzane.ma style bypasses). */
function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true;
  return allowedOrigins.includes(origin);
}

function isTrustedOrigin(origin: string, request: NextRequest): boolean {
  if (allowedOrigins.includes(origin)) return true;
  return origin === request.nextUrl.origin;
}

function isSameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) return isTrustedOrigin(origin, request);
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return isTrustedOrigin(new URL(referer).origin, request);
    } catch {
      return false;
    }
  }
  // No origin/referer headers: allow (non-browser clients); cookie protections still apply.
  return true;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const origin = request.headers.get("origin");

  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    if (pathname.startsWith("/api/")) {
      const response = new NextResponse(null, { status: 204 });
      if (isAllowedOrigin(origin)) {
        response.headers.set("Access-Control-Allow-Origin", origin || "*");
        Object.entries(corsHeaders).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      }
      return response;
    }
  }

  // Basic CSRF/origin defense for cookie-authenticated API mutations.
  if (
    pathname.startsWith("/api/") &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    !isSameOriginMutation(request)
  ) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  // Optimistic admin gate (cookie presence) — real session verification
  // happens in (dashboard)/layout.tsx and requireAdmin() on API routes.
  const sessionToken =
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!sessionToken) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Note: no login→admin redirect here. A forged/stale session cookie would
  // bounce between /admin and /admin/login forever; the dashboard layout's
  // real auth() check is the source of truth.

  const response = NextResponse.next();

  // Add CORS headers to API responses
  if (pathname.startsWith("/api/")) {
    if (isAllowedOrigin(origin)) {
      response.headers.set("Access-Control-Allow-Origin", origin || "*");
      Object.entries(corsHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};
