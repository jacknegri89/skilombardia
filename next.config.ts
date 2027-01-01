import type { NextConfig } from "next";
import path from "node:path";

const DAY = 86_400;

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
];

const config: NextConfig = {
  turbopack: { root: path.resolve(".") },
  transpilePackages: ["three"],
  poweredByHeader: false,
  devIndicators: false,
  // Ogni build ha la sua copia offline: vedi public/sw.js.
  env: { NEXT_PUBLIC_BUILD_ID: Date.now().toString(36) },
  images: { minimumCacheTTL: 31 * DAY },
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    {
      source: "/:folder(photos|sat|mappa|terrain|fonts|icons|share|intro)/:file*",
      headers: [{ key: "Cache-Control", value: `public, max-age=${DAY}, stale-while-revalidate=${7 * DAY}` }],
    },
  ],
};

export default config;
