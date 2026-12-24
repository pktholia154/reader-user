import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedBooks, getTaxonomies } from '@/lib/data/catalog-service';
import { BookGridItem } from '@/components/molecules/BookGridItem';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { SectionHeader } from '@/components/molecules/SectionHeader';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const taxonomies = await getTaxonomies();
    const params: Array<{ lang: string; categorySlug: string; subcategorySlug: string }> = [];
    for (const t of taxonomies) {
      for (const c of t.categories) {
        for (const s of c.subcategories) {
          params.push({ lang: t.langCode, categorySlug: c.slug, subcategorySlug: s.slug });
        }
      }
    }
    return params;
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; categorySlug: string; subcategorySlug: string }>;
}): Promise<Metadata> {
  const { lang, categorySlug, subcategorySlug } = await params;
  const [taxonomies, allBooks] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const taxonomy = taxonomies.find((t) => t.langCode === lang);
  const category = taxonomy?.categories.find((c) => c.slug === categorySlug);
  const sub = category?.subcategories.find((s) => s.slug === subcategorySlug);
  if (!taxonomy || !category || !sub) return { title: 'Curriculum Track' };
  const books = allBooks.filter(
    (b) => b.language === lang && b.subcategorySlug === subcategorySlug
  );
  return {
    title: `${sub.name} · ${category.name}`,
    description: sub.seoDesc,
    robots: books.length > 0 ? { index: true, follow: true } : { index: false, follow: true },
    alternates: { canonical: `/subjects/${lang}/${categorySlug}/${subcategorySlug}` },
  };
}

export default async function SubcategoryHubPage({
  params,
}: {
  params: Promise<{ lang: string; categorySlug: string; subcategorySlug: string }>;
}) {
  const { lang, categorySlug, subcategorySlug } = await params;
  const [taxonomies, allBooks] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const taxonomy = taxonomies.find((t) => t.langCode === lang);
  const category = taxonomy?.categories.find((c) => c.slug === categorySlug);
  const sub = category?.subcategories.find((s) => s.slug === subcategorySlug);
  if (!taxonomy || !category || !sub) notFound();

  const books = allBooks.filter(
    (b) => b.language === lang && b.subcategorySlug === subcategorySlug
  );
  const relatedSubs = category.subcategories
    .filter((s) => s.slug !== subcategorySlug)
    .slice(0, 6);

  return (
    <PageShell
      dir={taxonomy.dir}
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: taxonomy.nativeName || taxonomy.name, href: `/subjects/${lang}` },
        { label: category.name, href: `/subjects/${lang}/${categorySlug}` },
        { label: sub.name },
      ]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'CollectionPage',
            name: sub.name,
            description: sub.seoDesc,
            url: absoluteUrl(`/subjects/${lang}/${categorySlug}/${subcategorySlug}`),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: taxonomy.name, item: absoluteUrl(`/subjects/${lang}`) },
              { '@type': 'ListItem', position: 3, name: category.name, item: absoluteUrl(`/subjects/${lang}/${categorySlug}`) },
              { '@type': 'ListItem', position: 4, name: sub.name, item: absoluteUrl(`/subjects/${lang}/${categorySlug}/${subcategorySlug}`) },
            ],
          },
        ]}
      />

      <header className="space-y-1.5 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          {sub.name}
        </Heading>
        <Text size="sm" tone="muted" className="max-w-2xl">
          {sub.seoDesc}
        </Text>
      </header>

      <Divider />

      <section className="py-8">
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3.5 sm:gap-y-6 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {books.map((book) => (
            <BookGridItem key={book.id} book={book} LinkComponent={Link} />
          ))}
        </div>
      </section>

      {relatedSubs.length > 0 && (
        <>
          <Divider />
          <section className="pt-8">
            <SectionHeader title={`Related Tracks in ${category.name}`} className="mb-4" />
            <div className="flex flex-wrap gap-2">
              {relatedSubs.map((r) => (
                <Link
                  key={r.id}
                  href={`/subjects/${lang}/${categorySlug}/${r.slug}`}
                  className="inline-flex min-h-10 items-center rounded-full bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-accent)]"
                >
                  {r.name}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </PageShell>
  );
}
