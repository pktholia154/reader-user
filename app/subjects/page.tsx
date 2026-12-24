import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { getPublishedBooks, getTaxonomies } from '@/lib/data/catalog-service';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Global Subjects Directory',
  description:
    'Browse all languages, academic disciplines, and curriculum subcategories in MegaRead.',
  alternates: { canonical: '/subjects' },
};

export default async function SubjectsDirectoryPage() {
  const [taxonomies, books] = await Promise.all([getTaxonomies(), getPublishedBooks()]);

  return (
    <PageShell
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Subjects' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'CollectionPage', name: 'Global Subjects Directory', url: absoluteUrl('/subjects') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Subjects', item: absoluteUrl('/subjects') },
            ],
          },
        ]}
      />

      <header className="mb-8 space-y-1.5 text-start">
        <Heading as="h1" scale="3xl">
          Subjects Directory
        </Heading>
        <Text size="sm" tone="muted" className="max-w-2xl">
          Navigate published disciplines by language, script direction, and curriculum track.
        </Text>
      </header>

      <div className="space-y-10">
        {taxonomies.map((lang, idx) => {
          const langBooks = books.filter((b) => b.language === lang.langCode);
          return (
            <React.Fragment key={lang.langCode}>
              {idx > 0 && <Divider />}
              <section dir={lang.dir} className="space-y-5 text-start">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <Heading as="h2" scale="2xl">
                      <Link
                        href={`/subjects/${lang.langCode}`}
                        className="transition-colors hover:text-[var(--mr-accent)]"
                      >
                        {lang.name} ({lang.nativeName || lang.langCode})
                      </Link>
                    </Heading>
                    <Text size="sm" tone="muted" className="mt-1">
                      {lang.seoDesc}
                    </Text>
                  </div>
                  <Text size="xs" tone="muted" tabular>
                    {langBooks.length} published · {lang.dir.toUpperCase()}
                  </Text>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {lang.categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl bg-[var(--mr-surface-subtle)] p-5 transition-colors hover:bg-[var(--mr-surface-hover)]"
                    >
                      <Link
                        href={`/subjects/${lang.langCode}/${cat.slug}`}
                        className="group flex items-center justify-between gap-2"
                      >
                        <Heading
                          as="h3"
                          scale="lg"
                          className="transition-colors group-hover:text-[var(--mr-accent)]"
                        >
                          {cat.name}
                        </Heading>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--mr-muted)] rtl:rotate-180" aria-hidden="true" />
                      </Link>
                      <Text size="xs" tone="muted" className="mt-1.5 line-clamp-2">
                        {cat.seoDesc}
                      </Text>

                      {cat.subcategories.length > 0 && (
                        <ul className="mt-3.5 space-y-1.5 border-t border-[var(--mr-hairline)] pt-3 text-[var(--mr-text-xs)]">
                          {cat.subcategories.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={`/subjects/${lang.langCode}/${cat.slug}/${sub.slug}`}
                                className="font-semibold text-[var(--mr-accent)] hover:underline"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </React.Fragment>
          );
        })}
      </div>
    </PageShell>
  );
}
