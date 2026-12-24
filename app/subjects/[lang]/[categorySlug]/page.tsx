import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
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
    const params: Array<{ lang: string; categorySlug: string }> = [];
    for (const t of taxonomies) {
      for (const c of t.categories) {
        params.push({ lang: t.langCode, categorySlug: c.slug });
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
  params: Promise<{ lang: string; categorySlug: string }>;
}): Promise<Metadata> {
  const { lang, categorySlug } = await params;
  const [taxonomies, allBooks] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const taxonomy = taxonomies.find((t) => t.langCode === lang);
  const category = taxonomy?.categories.find((c) => c.slug === categorySlug);
  if (!taxonomy || !category) return { title: 'Subject Category' };
  const books = allBooks.filter(
    (b) => b.language === lang && b.categorySlug === categorySlug
  );
  return {
    title: `${category.name} (${taxonomy.name})`,
    description: category.seoDesc,
    robots: books.length > 0 ? { index: true, follow: true } : { index: false, follow: true },
    alternates: { canonical: `/subjects/${lang}/${categorySlug}` },
  };
}

export default async function CategoryHubPage({
  params,
}: {
  params: Promise<{ lang: string; categorySlug: string }>;
}) {
  const { lang, categorySlug } = await params;
  const [taxonomies, allBooks] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const taxonomy = taxonomies.find((t) => t.langCode === lang);
  const category = taxonomy?.categories.find((c) => c.slug === categorySlug);
  if (!taxonomy || !category) notFound();

  const books = allBooks.filter(
    (b) => b.language === taxonomy.langCode && b.categorySlug === category.slug
  );

  return (
    <PageShell
      dir={taxonomy.dir}
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Subjects', href: '/subjects' },
        { label: taxonomy.nativeName || taxonomy.name, href: `/subjects/${lang}` },
        { label: category.name },
      ]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'CollectionPage',
            name: category.name,
            description: category.seoDesc,
            url: absoluteUrl(`/subjects/${lang}/${categorySlug}`),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Subjects', item: absoluteUrl('/subjects') },
              { '@type': 'ListItem', position: 3, name: taxonomy.name, item: absoluteUrl(`/subjects/${lang}`) },
              { '@type': 'ListItem', position: 4, name: category.name, item: absoluteUrl(`/subjects/${lang}/${categorySlug}`) },
            ],
          },
        ]}
      />

      <header className="space-y-1.5 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          {category.name}
        </Heading>
        <Text size="sm" tone="muted" className="max-w-2xl">
          {category.seoDesc}
        </Text>
      </header>

      <Divider />

      {category.subcategories.length > 0 && (
        <>
          <section className="py-8">
            <SectionHeader title="Curriculum Tracks" className="mb-4" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {category.subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/subjects/${lang}/${categorySlug}/${sub.slug}`}
                  className="group rounded-2xl bg-[var(--mr-surface-subtle)] p-4 text-start transition-colors hover:bg-[var(--mr-surface-hover)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {sub.name}
                    </h3>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mr-muted)] rtl:rotate-180" aria-hidden="true" />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                    {sub.seoDesc}
                  </p>
                </Link>
              ))}
            </div>
          </section>
          <Divider />
        </>
      )}

      <section className="pt-8">
        <SectionHeader
          title="Published Textbooks"
          subtitle={`${books.length} ${books.length === 1 ? 'volume' : 'volumes'}`}
          className="mb-5"
        />
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3.5 sm:gap-y-6 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {books.map((book) => (
            <BookGridItem key={book.id} book={book} LinkComponent={Link} />
          ))}
        </div>
      </section>
    </PageShell>
  );
}
