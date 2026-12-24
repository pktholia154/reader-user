import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublishedBooks } from '@/lib/data/catalog-service';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { SearchExperience } from '@/components/organisms/SearchExperience';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Search Textbooks',
  description:
    'Search across MegaRead digital textbooks, authors, mathematical topics, and multilingual academic editions.',
  alternates: { canonical: '/search' },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, books] = await Promise.all([searchParams, getPublishedBooks()]);

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Search' }]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'SearchResultsPage',
            name: 'Search MegaRead Textbooks',
            url: absoluteUrl('/search'),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Search', item: absoluteUrl('/search') },
            ],
          },
        ]}
      />

      <header className="mb-6 space-y-1 text-start">
        <Heading as="h1" scale="3xl">
          Search
        </Heading>
        <Text size="sm" tone="muted">
          Find books by title, subject, author, or language.
        </Text>
      </header>

      <SearchExperience books={books} initialQuery={q || ''} />
    </PageShell>
  );
}
