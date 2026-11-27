// =============================================================================
// Next.js configuration.
// Docs: https://nextjs.org/docs/app/api-reference/config/next-config-js
// =============================================================================
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      // Run every CSS file through the Tailwind loader so `@import "tailwindcss"`
      // and `@apply` in globals.css work.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
