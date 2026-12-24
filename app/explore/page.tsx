import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublishedBooks } from '@/lib/data/catalog-service';
import { ExploreCatalogClient } from '@/components/catalog/ExploreCatalogClient';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Explore Textbooks',
  description:
    'Browse published digital textbooks by language, discipline, and study format.',
  alternates: { canonical: '/explore' },
};

export default async function ExplorePage() {
  const books = await getPublishedBooks();

  return (
    <PageShell
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Explore' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'CollectionPage', name: 'Explore MegaRead Textbooks', url: absoluteUrl('/explore') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Explore', item: absoluteUrl('/explore') },
            ],
          },
        ]}
      />

      <header className="mb-7 space-y-1.5 text-start">
        <Heading as="h1" scale="3xl">
          Explore Textbooks
        </Heading>
        <Text size="sm" tone="muted" className="max-w-2xl">
          Filter published editions by language or discipline. Switch seamlessly between grid and list views.
        </Text>
      </header>

      <ExploreCatalogClient books={books} />
    </PageShell>
  );
}
