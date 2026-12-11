import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Spotify requires 127.0.0.1 (not localhost) for redirects, so allow it in dev.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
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
