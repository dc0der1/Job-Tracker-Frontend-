import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Uploads (CVs, personal letters) go through a server action: up to 10 MB
    // per file, plus room for the multipart form around it.
    serverActions: { bodySizeLimit: "11mb" },
    // src/proxy.ts runs on /dashboard, and buffers request bodies up to this size.
    proxyClientMaxBodySize: "11mb",
  },
  // Security headers on every page and route.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other site may show these pages in a frame (stops clickjacking:
          // tricking someone into clicking buttons on a hidden copy of the app).
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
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
