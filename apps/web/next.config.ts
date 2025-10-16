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
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
