import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  // The renderer reads the installer's site-template/*.html at runtime (for
  // preview). Make sure those files are traced into the serverless bundle so
  // preview matches the generated pages in production too.
  outputFileTracingIncludes: {
    "/api/preview": ["./site-template/**"],
    "/preview/[collection]/[slug]": ["./site-template/**"],
  },
};

export default nextConfig;
