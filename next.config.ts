import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Explicit on purpose (spec 6.0): public content uses "use cache" + cacheTag.
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // A stray package-lock.json exists in a parent folder; pin the root here.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
