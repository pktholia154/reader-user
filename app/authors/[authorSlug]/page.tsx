import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAuthorWithBooks, getPublishedBooks } from '@/lib/data/catalog-service';
import { BookGridItem } from '@/components/molecules/BookGridItem';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { SectionHeader, StatInline } from '@/components/molecules/SectionHeader';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const books = await getPublishedBooks();
    const slugs = Array.from(new Set(books.map((b) => b.authorSlug).filter(Boolean)));
    return slugs.map((authorSlug) => ({ authorSlug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ authorSlug: string }>;
}): Promise<Metadata> {
  const { authorSlug } = await params;
  const author = await getAuthorWithBooks(authorSlug);
  if (!author) return { title: 'Author Profile' };
  return {
    title: `${author.name} — Author Profile`,
    description: author.bio,
    alternates: { canonical: `/authors/${author.slug}` },
  };
}

export default async function AuthorProfilePage({
  params,
}: {
  params: Promise<{ authorSlug: string }>;
}) {
  const { authorSlug } = await params;
  const author = await getAuthorWithBooks(authorSlug);
  if (!author) notFound();

  return (
    <PageShell
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: author.name }]}
    >
      <JsonLdGraph
        graph={[
          {
            '@type': 'ProfilePage',
            name: author.name,
            url: absoluteUrl(`/authors/${author.slug}`),
            mainEntity: { '@type': 'Person', name: author.name, description: author.bio },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: author.name, item: absoluteUrl(`/authors/${author.slug}`) },
            ],
          },
        ]}
      />

      <header className="space-y-4 pb-8 text-start">
        <div className="space-y-1.5">
          <Text size="xs" tone="accent" weight="semibold">
            Academic Author
          </Text>
          <Heading as="h1" scale="3xl">
            {author.name}
          </Heading>
          <Text size="sm" tone="muted" className="max-w-2xl">
            {author.bio}
          </Text>
        </div>

        <dl className="grid grid-cols-2 gap-6 pt-3 sm:grid-cols-4">
          <StatInline label={author.books.length === 1 ? 'Volume' : 'Volumes'} value={author.books.length} />
          <StatInline label="Chapters" value={author.totalChapters} />
          <StatInline label="MCQs" value={author.totalQuestions} />
          <StatInline label="Languages" value={author.languages.join(', ').toUpperCase()} />
        </dl>
      </header>

      <Divider />

      <section className="pt-8">
        <SectionHeader title="Published Works" className="mb-5" />
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3.5 sm:gap-y-6 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {author.books.map((book) => (
            <BookGridItem key={book.id} book={book} LinkComponent={Link} />
          ))}
        </div>
      </section>
    </PageShell>
  );
}
