import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublishedBooks, getTaxonomies } from '@/lib/data/catalog-service';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { CategoriesBrowser } from '@/components/organisms/CategoriesBrowser';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Categories',
  description:
    'Browse published digital textbooks by discipline and language.',
  alternates: { canonical: '/categories' },
};

export default async function CategoriesPage() {
  const [taxonomies, books] = await Promise.all([getTaxonomies(), getPublishedBooks()]);

  const totalDisciplines = taxonomies.reduce((acc, t) => acc + t.categories.length, 0);

  return (
    <PageShell
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Categories' }]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'CollectionPage',
            name: 'MegaRead Categories',
            url: absoluteUrl('/categories'),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Categories', item: absoluteUrl('/categories') },
            ],
          },
        ]}
      />

      <header className="mb-6 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-4 text-start sm:p-5">
        <p className="font-mono text-[var(--mr-text-xs)] font-medium text-[var(--mr-accent)] tabular-nums">
          {totalDisciplines} disciplines · {books.length} volumes · {taxonomies.length} languages
        </p>
        <Heading as="h1" scale="3xl" className="mt-1">
          Categories
        </Heading>
        <Text size="sm" tone="secondary" className="mt-1 max-w-2xl">
          Explore structured academic disciplines across English, Hindi, and Arabic editions.
        </Text>
      </header>

      <CategoriesBrowser taxonomies={taxonomies} books={books} />
    </PageShell>
  );
}
