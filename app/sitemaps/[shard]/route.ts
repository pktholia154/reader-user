import { NextResponse } from 'next/server';
import {
  getBookChapters,
  getPublishedBooks,
  getTaxonomies,
} from '@/lib/data/catalog-service';
import {
  SITE_URL,
  SITEMAP_SHARD_SIZE,
  XML_HEADERS,
  buildUrlSetXml,
  type SitemapUrlEntry,
} from '@/lib/seo/sitemap-helpers';

export const revalidate = 3600;

export async function GET(
  _req: Request,
  context: { params: Promise<{ shard: string }> }
) {
  const { shard } = await context.params;
  const now = new Date().toISOString();

  if (shard === 'static.xml') {
    const entries: SitemapUrlEntry[] = [
      { loc: `${SITE_URL}/`, lastmod: now, changefreq: 'daily', priority: 1.0 },
      { loc: `${SITE_URL}/categories`, lastmod: now, changefreq: 'daily', priority: 0.9 },
      { loc: `${SITE_URL}/explore`, lastmod: now, changefreq: 'daily', priority: 0.9 },
      { loc: `${SITE_URL}/search`, lastmod: now, changefreq: 'weekly', priority: 0.7 },
      { loc: `${SITE_URL}/subjects`, lastmod: now, changefreq: 'weekly', priority: 0.8 },
      { loc: `${SITE_URL}/pricing`, lastmod: now, changefreq: 'monthly', priority: 0.6 },
      { loc: `${SITE_URL}/about`, lastmod: now, changefreq: 'monthly', priority: 0.5 },
      { loc: `${SITE_URL}/privacy`, lastmod: now, changefreq: 'yearly', priority: 0.3 },
      { loc: `${SITE_URL}/terms`, lastmod: now, changefreq: 'yearly', priority: 0.3 },
    ];
    return new NextResponse(buildUrlSetXml(entries), { status: 200, headers: XML_HEADERS });
  }

  if (shard === 'categories.xml') {
    const taxonomies = await getTaxonomies();
    const entries: SitemapUrlEntry[] = [];
    for (const lang of taxonomies) {
      entries.push({
        loc: `${SITE_URL}/subjects/${lang.langCode}`,
        lastmod: now,
        changefreq: 'weekly',
        priority: 0.8,
      });
      for (const cat of lang.categories) {
        entries.push({
          loc: `${SITE_URL}/subjects/${lang.langCode}/${cat.slug}`,
          lastmod: now,
          changefreq: 'weekly',
          priority: 0.7,
        });
        for (const sub of cat.subcategories) {
          entries.push({
            loc: `${SITE_URL}/subjects/${lang.langCode}/${cat.slug}/${sub.slug}`,
            lastmod: now,
            changefreq: 'weekly',
            priority: 0.6,
          });
        }
      }
    }
    return new NextResponse(buildUrlSetXml(entries), { status: 200, headers: XML_HEADERS });
  }

  if (shard === 'authors.xml') {
    const books = await getPublishedBooks();
    const authorMap = new Map<string, string>();
    for (const book of books) {
      if (!authorMap.has(book.authorSlug)) {
        authorMap.set(book.authorSlug, book.updatedAt);
      }
    }
    const entries: SitemapUrlEntry[] = Array.from(authorMap.entries()).map(
      ([authorSlug, updatedAt]) => ({
        loc: `${SITE_URL}/authors/${authorSlug}`,
        lastmod: updatedAt,
        changefreq: 'monthly',
        priority: 0.6,
      })
    );
    return new NextResponse(buildUrlSetXml(entries), { status: 200, headers: XML_HEADERS });
  }

  const booksMatch = /^books-(\d+)\.xml$/.exec(shard);
  if (booksMatch) {
    const idx = Number(booksMatch[1]);
    const books = await getPublishedBooks();
    const start = idx * SITEMAP_SHARD_SIZE;
    if (idx > 0 && start >= books.length) {
      return new NextResponse('Shard not found', { status: 404 });
    }
    const slice = books.slice(start, start + SITEMAP_SHARD_SIZE);
    const entries: SitemapUrlEntry[] = slice.map((book) => ({
      loc: `${SITE_URL}${book.canonicalPath}`,
      lastmod: book.updatedAt,
      changefreq: 'weekly',
      priority: 0.9,
    }));
    return new NextResponse(buildUrlSetXml(entries), { status: 200, headers: XML_HEADERS });
  }

  const chaptersMatch = /^chapters-(\d+)\.xml$/.exec(shard);
  if (chaptersMatch) {
    const idx = Number(chaptersMatch[1]);
    const books = await getPublishedBooks();
    const allChapters = (
      await Promise.all(books.map((b) => getBookChapters(b.id, b.slug, b.manifestPath)))
    ).flat();
    const start = idx * SITEMAP_SHARD_SIZE;
    if (idx > 0 && start >= allChapters.length) {
      return new NextResponse('Shard not found', { status: 404 });
    }
    const slice = allChapters.slice(start, start + SITEMAP_SHARD_SIZE);
    const entries: SitemapUrlEntry[] = slice.map((ch) => ({
      loc: `${SITE_URL}${ch.canonicalPath}`,
      lastmod: ch.updatedAt,
      changefreq: 'monthly',
      priority: 0.8,
    }));
    return new NextResponse(buildUrlSetXml(entries), { status: 200, headers: XML_HEADERS });
  }

  return new NextResponse('Sitemap shard not found', { status: 404 });
}
