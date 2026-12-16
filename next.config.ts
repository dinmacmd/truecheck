import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // forbidden() on admin and business pages, rendered by app/forbidden.tsx
    authInterrupts: true,
    // useOffline() for the offline banner and retrying requests when the connection returns
    useOffline: true,
    // Report, AgriScan and company-document uploads go through Server Actions. Photos are downscaled on
    // the device first; 4 MB stays under Vercel's 4.5 MB request limit.
    serverActions: { bodySizeLimit: "4mb" },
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
