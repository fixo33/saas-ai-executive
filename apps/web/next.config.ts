import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // typedRoutes: true, // Temporarily disable typed routes for this story
  eslint: {
    ignoreDuringBuilds: true, // Temporarily ignore ESLint during builds for this story
  },
  // Debugging configurations
  productionBrowserSourceMaps: process.env.NODE_ENV === 'development',
  experimental: {
    // Enable other experimental features if needed
  },
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Better source maps for debugging
      config.devtool = isServer ? 'source-map' : 'eval-source-map';
      
      // Optimize for faster rebuilds during development
      config.cache = {
        type: 'filesystem',
        buildDependencies: {
          config: [__filename],
        },
      };
    }
    
    return config;
  },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
