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
