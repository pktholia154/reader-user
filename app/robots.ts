import type { MetadataRoute } from 'next';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://megaread.app').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  const privateDisallow = [
    '/api/',
    '/_data/',
    '/dashboard',
    '/offline',
    '/library/',
    '/achievements',
    '/account',
    '/auth/',
  ];

  return {
    rules: [
      {
        userAgent: ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-User'],
        allow: [
          '/',
          '/categories',
          '/explore',
          '/search',
          '/subjects/',
          '/books/',
          '/authors/',
          '/sitemaps/',
          '/pricing',
          '/about',
        ],
        disallow: privateDisallow,
      },
      {
        userAgent: ['GPTBot', 'CCBot', 'Google-Extended'],
        disallow: ['/'],
      },
      {
        userAgent: '*',
        allow: ['/'],
        disallow: privateDisallow,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
