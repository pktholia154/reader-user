import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublishedBooks, getTaxonomies } from '@/lib/data/catalog-service';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { HomeCatalogView } from '@/components/organisms/HomeCatalogView';
import { AppFeaturesSection } from '@/components/organisms/AppFeaturesSection';
import { Divider } from '@/components/atoms/Primitives';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'MegaRead — Interactive Digital Textbooks',
  description:
    'Read fast, accessible digital textbooks with KaTeX math, interactive simulations, offline study packs, and mastery quizzes.',
  alternates: { canonical: '/' },
};

export default async function HomePage() {
  const [books, taxonomies] = await Promise.all([getPublishedBooks(), getTaxonomies()]);
  const enCats = taxonomies.find((t) => t.langCode === 'en')?.categories || [];

  const categoryChips = enCats.map((c) => ({
    slug: c.slug,
    label: c.name.split(' & ')[0],
    href: `/subjects/en/${c.slug}`,
  }));

  return (
    <PageShell LinkComponent={Link}>
      <JsonLdGraph
        graph={[
          {
            '@type': 'WebSite',
            name: 'MegaRead',
            url: 'https://megaread.app/',
            potentialAction: {
              '@type': 'SearchAction',
              target: 'https://megaread.app/search?q={search_term_string}',
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@type': 'ItemList',
            name: 'Featured Digital Textbooks',
            numberOfItems: books.length,
            itemListElement: books.slice(0, 10).map((b, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `https://megaread.app${b.canonicalPath}`,
              name: b.title,
            })),
          },
        ]}
      />

      <HomeCatalogView books={books} categories={categoryChips} />

      <Divider className="my-10" />

      <AppFeaturesSection />
    </PageShell>
  );
}
