import type { NextConfig } from "next";

const nextConfig: NextConfig = {

   experimental: {
    serverActions: {
      bodySizeLimit: "5mb", // Bumps the limit so 1MB images pass through safely
    },
  },
  /* config options here */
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
