import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray lockfile in a parent directory confuses Next's workspace-root
  // detection; pin it to this project.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
