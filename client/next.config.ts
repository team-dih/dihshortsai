import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  experimental: {
    exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1",
  },
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/whisper/*": [
      "./node_modules/@remotion/whisper-web/dist/esm/index.mjs",
      "./node_modules/@remotion/whisper-web/main.js",
    ],
  },
  // /public media isn't content-hashed, so cache it for a day and revalidate in the background
  // for a week, instead of the default of re-checking on every visit.
  async headers() {
    const cacheControl = { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" };
    return [
      ...["/brand/:path*", "/demos/:path*", "/backgrounds/:path*", "/audio/:path*", "/wyr/:path*"].map((source) => ({
        source,
        headers: [cacheControl],
      })),
      // Cross-origin isolation, set on every page so client-side navigation keeps it. Auto Captions
      // transcribes on-device with @remotion/whisper-web, which needs SharedArrayBuffer.
      // "credentialless" still lets cross-origin media (voice previews) load, without cookies.
      // /checkout is left out: the Whop payment iframe and its wallet popups can't load under them.
      // Links into and out of /checkout are plain <a> tags so each side gets its own headers.
      {
        source: "/((?!checkout(?:/|$)).*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
