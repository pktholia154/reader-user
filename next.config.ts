import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  trailingSlash: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    webpackMemoryOptimizations: true,
    cpus: 1,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  async headers() {
    const publicCdnCacheHeader = {
      key: 'Cache-Control',
      value: 'public, s-maxage=3600, stale-while-revalidate=86400',
    };
    const privateNoStoreHeader = {
      key: 'Cache-Control',
      value: 'private, no-store',
    };

    return [
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:all*(svg|png|jpg|jpeg|webp|avif|woff2|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, must-revalidate',
          },
        ],
      },
      // CDN edge caching for public SSR/ISR pages (repeat visitors served from regional edge nodes without waking Cloud Run or reading Firestore)
      { source: '/', headers: [publicCdnCacheHeader] },
      { source: '/categories', headers: [publicCdnCacheHeader] },
      { source: '/explore', headers: [publicCdnCacheHeader] },
      { source: '/search', headers: [publicCdnCacheHeader] },
      { source: '/subjects', headers: [publicCdnCacheHeader] },
      { source: '/subjects/:path*', headers: [publicCdnCacheHeader] },
      { source: '/books/:path*', headers: [publicCdnCacheHeader] },
      { source: '/authors/:path*', headers: [publicCdnCacheHeader] },
      { source: '/about', headers: [publicCdnCacheHeader] },
      { source: '/pricing', headers: [publicCdnCacheHeader] },
      { source: '/privacy', headers: [publicCdnCacheHeader] },
      { source: '/terms', headers: [publicCdnCacheHeader] },
      // Never cache private/authenticated user routes on CDN edge
      { source: '/dashboard/:path*', headers: [privateNoStoreHeader] },
      { source: '/offline/:path*', headers: [privateNoStoreHeader] },
      { source: '/library/:path*', headers: [privateNoStoreHeader] },
      { source: '/achievements/:path*', headers: [privateNoStoreHeader] },
      { source: '/account/:path*', headers: [privateNoStoreHeader] },
      { source: '/auth/:path*', headers: [privateNoStoreHeader] },
    ];
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
