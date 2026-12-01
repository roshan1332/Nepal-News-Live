import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./lib/sources";

const nextConfig: NextConfig = {
  // The Dockerfile sets BUILD_STANDALONE=1 to get a small self-contained
  // server (.next/standalone/server.js). Local `npm start` keeps working as-is.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // Only the newsrooms' own image hosts go through the optimiser, so it
    // can't be used as an open image proxy. Others render unoptimised.
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({ protocol: "https" as const, hostname })),
    qualities: [70, 75],
    // Resized copies are kept a day. Not longer: if a resize ever fails,
    // Next.js caches the original for this long instead.
    minimumCacheTTL: 60 * 60 * 24,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        // The service worker must always be re-checked so updates roll out.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
