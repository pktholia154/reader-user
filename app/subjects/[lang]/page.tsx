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
    return taxonomies.map((t) => ({ lang: t.langCode }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const taxonomies = await getTaxonomies();
  const entry = taxonomies.find((t) => t.langCode === lang);
  if (!entry) return { title: 'Language Hub' };

  const languageAlternates: Record<string, string> = {};
  for (const t of taxonomies) {
    languageAlternates[t.langCode] = `/subjects/${t.langCode}`;
  }
  languageAlternates['x-default'] = '/subjects/en';

  return {
    title: `${entry.name} Academic Textbooks`,
    description: entry.seoDesc,
    alternates: { canonical: `/subjects/${entry.langCode}`, languages: languageAlternates },
  };
}

export default async function LanguageHubPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const [taxonomies, allBooks] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const taxonomy = taxonomies.find((t) => t.langCode === lang);
  if (!taxonomy) notFound();

  const books = allBooks.filter((b) => b.language === taxonomy.langCode);

  return (
    <PageShell
      dir={taxonomy.dir}
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Subjects', href: '/subjects' },
        { label: taxonomy.nativeName || taxonomy.name },
      ]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'CollectionPage',
            name: `${taxonomy.name} Textbooks`,
            inLanguage: taxonomy.langCode,
            url: absoluteUrl(`/subjects/${taxonomy.langCode}`),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Subjects', item: absoluteUrl('/subjects') },
              { '@type': 'ListItem', position: 3, name: taxonomy.name, item: absoluteUrl(`/subjects/${taxonomy.langCode}`) },
            ],
          },
        ]}
      />

      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 text-start">
        <div className="space-y-1.5">
          <Text size="xs" tone="accent" weight="semibold" className="uppercase">
            {taxonomy.langCode} · {taxonomy.dir}
          </Text>
          <Heading as="h1" scale="3xl">
            {taxonomy.nativeName || taxonomy.name} Library
          </Heading>
          <Text size="sm" tone="muted" className="max-w-2xl">
            {taxonomy.seoDesc}
          </Text>
        </div>

        <nav data-nosnippet aria-label="Switch language" className="flex flex-wrap gap-1.5">
          {taxonomies.map((t) => {
            const active = t.langCode === taxonomy.langCode;
            return (
              <Link
                key={t.langCode}
                href={`/subjects/${t.langCode}`}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                    : 'bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                }`}
              >
                {t.nativeName || t.name}
              </Link>
            );
          })}
        </nav>
      </header>

      <Divider />

      <section className="py-8">
        <SectionHeader title="Disciplines" className="mb-4" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {taxonomy.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/subjects/${taxonomy.langCode}/${cat.slug}`}
              className="group flex flex-col justify-between rounded-2xl bg-[var(--mr-surface-subtle)] p-4 text-start transition-colors hover:bg-[var(--mr-surface-hover)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                  {cat.name}
                </h3>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mr-muted)] rtl:rotate-180" aria-hidden="true" />
              </div>
              <p className="mt-1 line-clamp-2 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                {cat.seoDesc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <Divider />

      <section className="pt-8">
        <SectionHeader
          title="Published Volumes"
          subtitle={`${books.length} ${books.length === 1 ? 'book' : 'books'}`}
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
