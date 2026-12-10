import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A second build folder, so a build can be served beside another without replacing it.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
