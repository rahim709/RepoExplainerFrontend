import type { NextConfig } from "next";

const BACKEND_URL = (
  process.env.BACKEND_URL ?? "https://tambobackend-topaz.vercel.app"
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  // The browser only talks to this site, which forwards /api to the backend.
  // That makes the session cookie first-party: Safari and incognito windows
  // block it otherwise.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` },
    ];
  },
  experimental: { proxyTimeout: 180_000 },
  // Run ESLint separately via `npm run lint` (avoids deprecated next lint)
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Stub optional peer deps from @standard-community/standard-json
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      effect: false,
      sury: false,
      "@valibot/to-json-schema": false,
    };
    return config;
  },
};

export default nextConfig;
