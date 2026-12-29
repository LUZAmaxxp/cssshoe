import type { NextConfig } from "next";

const securityHeaders = [
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "X-XSS-Protection",
    value: "1; mode=block",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "X-Permitted-Cross-Domain-Policies",
    value: "none",
  },
  {
    key: "Content-Security-Policy",
    value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; img-src 'self' data: blob: https://res.cloudinary.com https://*.tile.openstreetmap.org https://www.facebook.com https://www.google-analytics.com https://*.google-analytics.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://va.vercel-scripts.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.ably.io wss://*.ably.io https://vitals.vercel-insights.com https://va.vercel-scripts.com https://www.facebook.com https://graph.facebook.com https://res.cloudinary.com https://*.tile.openstreetmap.org https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com https://www.googletagmanager.com ws://localhost:* ws://127.0.0.1:* http://localhost:* http://127.0.0.1:*; font-src 'self' data:; media-src 'self' https://res.cloudinary.com blob:; worker-src 'self' blob:; frame-src 'self' https://www.facebook.com",
  },
];

const noStoreHeaders = [
  {
    key: "Cache-Control",
    value: "no-store, no-cache, must-revalidate",
  },
  {
    key: "Pragma",
    value: "no-cache",
  },
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1024, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/transitions/(.*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      // Never cache: session/auth traffic and admin-only endpoints (PII,
      // analytics). Public catalog GETs (/api/products, /categories) keep
      // the s-maxage set in their route handlers — config must not override
      // it (same-key config headers win over route-set ones).
      {
        source: "/api/auth/(.*)",
        headers: [...securityHeaders, ...noStoreHeaders],
      },
      {
        source: "/api/analytics",
        headers: [...securityHeaders, ...noStoreHeaders],
      },
      {
        source: "/api/orders",
        headers: [...securityHeaders, ...noStoreHeaders],
      },
      {
        source: "/api/conversations",
        headers: [...securityHeaders, ...noStoreHeaders],
      },
      {
        source: "/api/messages",
        headers: [...securityHeaders, ...noStoreHeaders],
      },
      {
        source: "/api/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
