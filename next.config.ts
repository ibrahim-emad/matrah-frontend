import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

// The site is served from the root of its OpenShift route by default. Set
// BASE_PATH (for example /matrah) at build time to serve it under a sub-path.
// `trailingSlash` is load-bearing: without it the export emits `ar/explore.html`,
// which a static server will not serve at `/ar/explore`.
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  reactCompiler: true,
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
