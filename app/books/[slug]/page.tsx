import React from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import {
  getBookChapters,
  getBookRecordBySlug,
  getRelatedBooks,
  lookupRedirect,
} from '@/lib/data/catalog-service';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { SectionHeader, StatInline } from '@/components/molecules/SectionHeader';
import { BookActionsClient } from '@/components/catalog/BookActionsClient';
import { BookCarousel } from '@/components/organisms/BookCarousel';
import { PageShell } from '@/components/templates/PageShell';
import { JsonLdGraph } from '@/components/reader/RichMathServer';

export const revalidate = 60;

const FEATURE_LABELS: Record<string, string> = {
  math: 'KaTeX Equations',
  plot: 'Interactive Plots',
  html5: 'HTML5 Simulations',
  svg: 'Vector Diagrams',
  code: 'Verified Code',
  flashcard: 'Recall Flashcards',
  mcq: 'Mastery Exams',
};

function stripInlineMarkdown(input: string): string {
  return input.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { status, book } = await getBookRecordBySlug(slug);
  if (status !== 'published' || !book) {
    return { title: 'Textbook Not Found', robots: { index: false, follow: false } };
  }

  return {
    title: book.seoTitle || book.title,
    description: book.seoDescription || book.shortDescription,
    alternates: { canonical: book.canonicalPath },
    openGraph: {
      type: 'book',
      title: book.seoTitle || book.title,
      description: book.seoDescription || book.shortDescription,
      images: [
        {
          url: `/api/og/book/${book.slug}`,
          width: 1200,
          height: 630,
          alt: `${book.title} by ${book.author}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: book.seoTitle || book.title,
      description: book.seoDescription || book.shortDescription,
      images: [`/api/og/book/${book.slug}`],
    },
  };
}

export default async function BookDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const redirectRec = await lookupRedirect(`/books/${slug}`);
  if (redirectRec && redirectRec.toPath !== `/books/${slug}`) {
    permanentRedirect(redirectRec.toPath);
  }

  const { status, book, raw } = await getBookRecordBySlug(slug);
  if (status === 'missing' || !book) {
    notFound();
  }

  if (status === 'archived') {
    return (
      <PageShell
        maxWidth="narrow"
        LinkComponent={Link}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Archived Edition' }]}
      >
        <div className="py-14 text-center space-y-3">
          <Text size="xs" tone="muted" weight="semibold" className="uppercase">
            410 Gone · Edition Retired
          </Text>
          <Heading as="h1" scale="2xl">
            This edition has been archived
          </Heading>
          <Text size="sm" tone="muted" className="mx-auto max-w-md">
            {book.title} has been superseded in the MegaRead catalog.
          </Text>
          <Link
            href="/categories"
            className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-[var(--mr-accent)] px-5 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
          >
            Browse Current Catalog
          </Link>
        </div>
      </PageShell>
    );
  }

  const [chapters, related] = await Promise.all([
    getBookChapters(book.id, book.slug, raw?.manifestPath || book.manifestPath),
    getRelatedBooks(book, 12),
  ]);

  const hasSubcategory = Boolean(book.subcategorySlug && book.subcategoryName);
  const breadcrumbs = [
    { label: 'Home', href: '/' },
    { label: book.categoryName, href: `/subjects/${book.language}/${book.categorySlug}` },
    ...(hasSubcategory
      ? [
          {
            label: book.subcategoryName,
            href: `/subjects/${book.language}/${book.categorySlug}/${book.subcategorySlug}`,
          },
        ]
      : []),
    { label: book.title },
  ];

  const jsonLdBreadcrumbs = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://megaread.app/' },
    {
      '@type': 'ListItem',
      position: 2,
      name: book.categoryName,
      item: `https://megaread.app/subjects/${book.language}/${book.categorySlug}`,
    },
    ...(hasSubcategory
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: book.subcategoryName,
            item: `https://megaread.app/subjects/${book.language}/${book.categorySlug}/${book.subcategorySlug}`,
          },
        ]
      : []),
    {
      '@type': 'ListItem',
      position: hasSubcategory ? 4 : 3,
      name: book.title,
      item: `https://megaread.app${book.canonicalPath}`,
    },
  ];

  const descriptionText = book.fullDescription || book.shortDescription;

  return (
    <PageShell dir={book.dir} LinkComponent={Link} breadcrumbs={breadcrumbs}>
      <JsonLdGraph
        graph={[
          {
            '@type': 'Book',
            name: book.title,
            author: { '@type': 'Person', name: book.author },
            inLanguage: book.language,
            description: descriptionText || undefined,
            numberOfPages: Math.max(1, Math.round(book.totalWords / 300)),
            image: `https://megaread.app/api/og/book/${book.slug}`,
            url: `https://megaread.app${book.canonicalPath}`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: jsonLdBreadcrumbs,
          },
        ]}
      />

      {/* Book Header Card */}
      <section className="mb-8 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-5 md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:gap-8">
          <BookMonogram
            slug={book.slug}
            title={book.title}
            categorySlug={book.categorySlug}
            size="xl"
            className="self-start"
          />

          <div className="min-w-0 flex-1 text-start">
            <Text size="xs" tone="accent" weight="semibold" className="font-mono uppercase tracking-wider">
              {hasSubcategory ? `${book.categoryName} · ${book.subcategoryName}` : book.categoryName}
            </Text>
            <Heading as="h1" scale="3xl" className="mt-1.5">
              {book.title}
            </Heading>
            {book.subtitle && (
              <Text size="base" tone="muted" className="mt-1.5">
                {book.subtitle}
              </Text>
            )}
            <Text size="sm" tone="muted" className="mt-2">
              By{' '}
              <Link
                href={`/authors/${book.authorSlug}`}
                className="font-semibold text-[var(--mr-fg)] hover:text-[var(--mr-accent)] hover:underline"
              >
                {book.author}
              </Link>
            </Text>

            {descriptionText && (
              <Text
                size="sm"
                tone="secondary"
                className="mt-4 max-w-[70ch] whitespace-pre-line leading-relaxed"
              >
                {descriptionText}
              </Text>
            )}

            <BookActionsClient book={book} chapters={chapters} />

            {/* Crisp inline metrics */}
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--mr-border)] pt-5 sm:grid-cols-4">
              <StatInline label="Chapters" value={chapters.length} />
              <StatInline label="MCQs" value={book.totalQuestions} />
              <StatInline label="Study Time" value={`${book.estTotalMins}m`} />
              <StatInline label="Language" value={book.language.toUpperCase()} />
            </dl>

            {book.features.length > 0 && (
              <Text size="xs" tone="muted" className="mt-4">
                Includes: {book.features.map((f) => FEATURE_LABELS[f] || f).join(' · ')}
              </Text>
            )}
          </div>
        </div>
      </section>

      {/* Bordered Chapter Table of Contents */}
      <section aria-labelledby="toc-heading" className="pb-8">
        <SectionHeader
          id="toc-heading"
          title="Chapters"
          subtitle="Reading section + summative mastery exam in every chapter"
          className="mb-4"
        />

        {chapters.length === 0 ? (
          <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-10 text-center">
            <p className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
              No chapters published yet
            </p>
            <p className="mt-1 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              Published chapters for this edition will appear here automatically from Firebase.
            </p>
          </div>
        ) : (
          <ol className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] divide-y divide-[var(--mr-hairline)]">
            {chapters.map((ch) => (
              <li key={ch.id}>
                <Link
                  href={ch.canonicalPath}
                  className="group flex items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-[var(--mr-surface-subtle)] sm:gap-4 sm:px-5 sm:py-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-mono text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] tabular-nums">
                      CH {ch.paddedNum} · {ch.estReadMins} min · {ch.questionCount} MCQs
                    </p>
                    <h3 className="font-display text-[var(--mr-text-card)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {ch.title}
                    </h3>
                    {ch.summary && (
                      <p className="line-clamp-1 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                        {stripInlineMarkdown(ch.summary)}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--mr-accent)] rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Related Editions as 3.5-item Carousel */}
      {related.length > 0 && (
        <>
          <Divider />
          <div className="pt-8">
            <BookCarousel
              id="related-books"
              title="Related Editions"
              subtitle="Continue exploring adjacent disciplines"
              books={related}
              viewAllHref="/categories"
            />
          </div>
        </>
      )}
    </PageShell>
  );
}
