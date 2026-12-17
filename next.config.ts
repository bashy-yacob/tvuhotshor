import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Explicit on purpose (spec 6.0): public content uses "use cache" + cacheTag.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Images are scaled in the browser first (components/admin/scale-image.ts). 6 MB is also the
      // request limit of a Netlify function, so development fails where production would.
      bodySizeLimit: "6mb",
    },
  },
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
