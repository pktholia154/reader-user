import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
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
    host: siteUrl,
  };
}
