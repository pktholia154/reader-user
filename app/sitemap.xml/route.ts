import { NextResponse } from 'next/server';
import { getBookChapters, getPublishedBooks } from '@/lib/data/catalog-service';
import {
  SITE_URL,
  SITEMAP_SHARD_SIZE,
  XML_HEADERS,
  buildSitemapIndexXml,
  computeShardCount,
  type SitemapIndexEntry,
} from '@/lib/seo/sitemap-helpers';

export const revalidate = 3600;

export async function GET() {
  const books = await getPublishedBooks();
  const chapterCounts = await Promise.all(
    books.map(async (b) => {
      const chs = await getBookChapters(b.id, b.slug);
      return chs.length;
    })
  );
  const totalChapters = chapterCounts.reduce((acc, n) => acc + n, 0);

  const now = new Date().toISOString();
  const bookShards = computeShardCount(books.length, SITEMAP_SHARD_SIZE);
  const chapterShards = computeShardCount(totalChapters, SITEMAP_SHARD_SIZE);

  const entries: SitemapIndexEntry[] = [
    { loc: `${SITE_URL}/sitemaps/static.xml`, lastmod: now },
    { loc: `${SITE_URL}/sitemaps/categories.xml`, lastmod: now },
    { loc: `${SITE_URL}/sitemaps/authors.xml`, lastmod: now },
  ];

  for (let i = 0; i < bookShards; i += 1) {
    entries.push({ loc: `${SITE_URL}/sitemaps/books-${i}.xml`, lastmod: now });
  }

  for (let i = 0; i < chapterShards; i += 1) {
    entries.push({ loc: `${SITE_URL}/sitemaps/chapters-${i}.xml`, lastmod: now });
  }

  return new NextResponse(buildSitemapIndexXml(entries), { status: 200, headers: XML_HEADERS });
}
