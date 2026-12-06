import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  // /public media isn't content-hashed, so cache it for a day and revalidate in the background
  // for a week, instead of the default of re-checking on every visit.
  async headers() {
    const cacheControl = { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" };
    return ["/demos/:path*", "/backgrounds/:path*", "/audio/:path*", "/wyr/:path*"].map((source) => ({
      source,
      headers: [cacheControl],
    }));
  },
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
