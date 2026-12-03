import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // RFC-006.2: fix the private-review switch at build time, so the prerendered
  // shell and runtime-rendered parts always agree. Not a secret; no value needed.
  env: { PANELLI_REVIEW_ASSETS: process.env.PANELLI_REVIEW_ASSETS === "off" ? "off" : "on" },
  // Demo: no indexing for any response, including the CSV/XLSX fixtures.
  // Not an access control.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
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
