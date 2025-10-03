import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    typedRoutes: true, // Enable type-safe navigation
  },
};

export default nextConfig;
