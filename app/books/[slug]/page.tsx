import React from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import {
  getBookChapters,
  getBookRecordBySlug,
  getPublishedBooks,
  getRelatedBooks,
  lookupRedirect,
} from '@/lib/data/catalog-service';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { BookActionsClient } from '@/components/catalog/BookActionsClient';
import { BookCarousel } from '@/components/organisms/BookCarousel';
import { PageShell } from '@/components/templates/PageShell';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const books = await getPublishedBooks();
    return books.map((b) => ({ slug: b.slug }));
  } catch {
    return [];
  }
}

const FEATURE_LABELS: Record<string, string> = {
  math: 'KaTeX Equations',
  plot: 'Interactive Plots',
  html5: 'HTML5 Simulations',
  svg: 'Vector Diagrams',
  chart: 'Data Charts',
  geo: 'Geometric Figures',
  code: 'Verified Code',
  flashcard: 'Recall Flashcards',
  mcq: 'Mastery Exams',
  mermaid: 'Flow Diagrams',
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  ar: 'Arabic',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
};

function stripInlineMarkdown(input: string): string {
  return input
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

function formatDuration(totalMins: number): string {
  if (totalMins < 60) return `${Math.max(1, totalMins)}m`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatMonthYear(isoDate?: string): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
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
      url: absoluteUrl(book.canonicalPath),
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
        <div className="space-y-3 py-14 text-center">
          <Text size="xs" tone="muted" weight="semibold">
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
    { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
    {
      '@type': 'ListItem',
      position: 2,
      name: book.categoryName,
      item: absoluteUrl(`/subjects/${book.language}/${book.categorySlug}`),
    },
    ...(hasSubcategory
      ? [
          {
            '@type': 'ListItem',
            position: 3,
            name: book.subcategoryName,
            item: absoluteUrl(`/subjects/${book.language}/${book.categorySlug}/${book.subcategorySlug}`),
          },
        ]
      : []),
    {
      '@type': 'ListItem',
      position: hasSubcategory ? 4 : 3,
      name: book.title,
      item: absoluteUrl(book.canonicalPath),
    },
  ];

  const seoSummaryText = book.seoDescription || book.shortDescription;
  const fullDescriptionText = book.fullDescription || book.shortDescription || seoSummaryText;
  const fullParagraphs = fullDescriptionText ? splitParagraphs(fullDescriptionText) : [];

  const totalQuestions =
    book.totalQuestions || chapters.reduce((sum, ch) => sum + ch.questionCount, 0);
  const totalMins =
    book.estTotalMins || chapters.reduce((sum, ch) => sum + ch.estReadMins, 0);
  const totalWords =
    book.totalWords || chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
  const estPages = Math.max(1, Math.round(totalWords / 300));
  const languageLabel =
    LANGUAGE_LABELS[book.language.toLowerCase()] || book.language.toUpperCase();
  const updatedLabel = formatMonthYear(book.updatedAt || book.publishedAt);
  const featureList = book.features.map((f) => FEATURE_LABELS[f] || f);

  return (
    <PageShell dir={book.dir} LinkComponent={Link} breadcrumbs={breadcrumbs}>
      <JsonLdGraph
        graph={[
          {
            '@type': 'Book',
            name: book.title,
            author: { '@type': 'Person', name: book.author },
            inLanguage: book.language,
            description: fullDescriptionText || seoSummaryText || undefined,
            numberOfPages: estPages,
            image: absoluteUrl(`/api/og/book/${book.slug}`),
            url: absoluteUrl(book.canonicalPath),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: jsonLdBreadcrumbs,
          },
        ]}
      />

      {/* 1. Top Band: Thumbnail + Metadata + Primary Actions (Seamless on Page Canvas) */}
      <section aria-label="Book overview" className="pb-4 sm:pb-6">
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3.5 sm:grid-cols-[7.75rem_minmax(0,1fr)] sm:gap-x-5 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-x-7 md:gap-y-4">
          <BookMonogram
            slug={book.slug}
            title={book.title}
            categorySlug={book.categorySlug}
            size="lg"
            className="h-[5.5rem] w-[5.5rem] rounded-xl sm:h-[7.75rem] sm:w-[7.75rem] md:row-span-2 md:h-36 md:w-36"
          />

          <div className="min-w-0 text-start">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-[var(--mr-accent)]">
              <Link
                href={`/subjects/${book.language}/${book.categorySlug}`}
                className="hover:underline"
              >
                {book.categoryName}
              </Link>
              {hasSubcategory && (
                <>
                  <span aria-hidden="true" className="text-[var(--mr-muted)]">
                    /
                  </span>
                  <Link
                    href={`/subjects/${book.language}/${book.categorySlug}/${book.subcategorySlug}`}
                    className="hover:underline"
                  >
                    {book.subcategoryName}
                  </Link>
                </>
              )}
            </div>

            <h1 className="font-display mt-1 text-[clamp(1.25rem,2.3vw,1.95rem)] font-bold leading-[1.18] tracking-tight text-[var(--mr-fg)] [text-wrap:balance]">
              {book.title}
            </h1>

            {book.subtitle && (
              <p className="mt-1 line-clamp-2 text-[var(--mr-text-sm)] leading-[1.38] text-[var(--mr-muted)]">
                {book.subtitle}
              </p>
            )}

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--mr-muted)]">
              <span>
                By{' '}
                <Link
                  href={`/authors/${book.authorSlug}`}
                  className="font-semibold text-[var(--mr-fg)] transition-colors hover:text-[var(--mr-accent)] hover:underline"
                >
                  {book.author}
                </Link>
              </span>
              <span aria-hidden="true">·</span>
              <span>{languageLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{book.tier === 'pro' ? 'Pro Edition' : 'Free Edition'}</span>
              {updatedLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Updated {updatedLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="col-span-2 space-y-3 md:col-span-1 md:col-start-2">
            <BookActionsClient book={book} chapters={chapters} />

            {/* Dense Tabular Metrics Strip */}
            <dl className="grid grid-cols-4 gap-2 border-t border-[var(--mr-hairline)] pt-2.5 sm:gap-4 sm:pt-3">
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[var(--mr-muted)]">Chapters</dt>
                <dd className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[var(--mr-fg)] sm:text-base">
                  {chapters.length}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[var(--mr-muted)]">MCQs</dt>
                <dd className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[var(--mr-fg)] sm:text-base">
                  {totalQuestions}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[var(--mr-muted)]">Study Time</dt>
                <dd className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[var(--mr-fg)] sm:text-base">
                  {formatDuration(totalMins)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[var(--mr-muted)]">Length</dt>
                <dd className="font-mono mt-0.5 text-sm font-semibold tabular-nums text-[var(--mr-fg)] sm:text-base">
                  {totalWords > 0 ? `~${estPages}p` : book.language.toUpperCase()}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 2. SEO Description / Editorial Summary */}
      {(seoSummaryText || featureList.length > 0) && (
        <section
          aria-label="Book summary"
          className="border-t border-[var(--mr-hairline)] py-3.5 text-start sm:py-4"
        >
          {seoSummaryText && (
            <p className="max-w-[82ch] text-[var(--mr-text-sm)] leading-[1.48] text-[var(--mr-fg-secondary)] sm:text-[var(--mr-text-base)] sm:leading-[1.58]">
              {stripInlineMarkdown(seoSummaryText)}
            </p>
          )}
          {featureList.length > 0 && (
            <p className="mt-2 text-xs leading-[1.45] text-[var(--mr-muted)]">
              <span className="font-semibold text-[var(--mr-fg)]">Includes: </span>
              {featureList.join(' · ')}
            </p>
          )}
        </section>
      )}

      {/* 3. Table of Contents */}
      <section
        aria-labelledby="toc-heading"
        className="border-t border-[var(--mr-border)] py-4 text-start sm:py-6"
      >
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="toc-heading"
              className="font-display text-[var(--mr-text-lg)] font-semibold tracking-tight text-[var(--mr-fg)]"
            >
              Table of Contents
            </h2>
          </div>
          <p className="font-mono text-xs tabular-nums text-[var(--mr-muted)]">
            {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} · {totalQuestions}{' '}
            MCQs · {formatDuration(totalMins)}
          </p>
        </div>

        {chapters.length === 0 ? (
          <div className="border-y border-[var(--mr-border)] py-8 text-center">
            <p className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
              No chapters published yet
            </p>
            <p className="mt-1 text-xs text-[var(--mr-muted)]">
              Published chapters for this edition will appear here automatically.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-[var(--mr-hairline)] border-y border-[var(--mr-border)]">
            {chapters.map((ch) => (
              <li key={ch.id}>
                <Link
                  href={ch.canonicalPath}
                  className="group flex items-start gap-2.5 px-1 py-2.5 text-start transition-colors hover:bg-[var(--mr-surface-subtle)] sm:items-center sm:gap-3.5 sm:px-2.5 sm:py-3"
                >
                  <span className="mt-0.5 w-7 shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--mr-accent)] sm:mt-0 sm:w-8">
                    {ch.paddedNum}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[var(--mr-text-sm)] font-semibold leading-[1.32] text-[var(--mr-fg)] transition-colors group-hover:text-[var(--mr-accent)] sm:text-[var(--mr-text-card)]">
                      {ch.title}
                    </h3>
                    {ch.summary && (
                      <p className="mt-0.5 line-clamp-1 text-xs leading-[1.4] text-[var(--mr-muted)]">
                        {stripInlineMarkdown(ch.summary)}
                      </p>
                    )}
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--mr-muted)] sm:hidden">
                      {ch.estReadMins}m · {ch.questionCount} MCQs
                    </p>
                  </div>

                  <span className="hidden shrink-0 font-mono text-xs tabular-nums text-[var(--mr-muted)] sm:inline-block">
                    {ch.estReadMins}m · {ch.questionCount} MCQs
                  </span>

                  <ChevronRight
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--mr-accent)] sm:mt-0 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* 4. Full Description & Edition Details */}
      <section
        aria-labelledby="about-heading"
        className="border-t border-[var(--mr-border)] py-5 text-start sm:py-7"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)] lg:gap-10">
          {/* Full Editorial Description + Author Note */}
          <div className="min-w-0">
            <h2
              id="about-heading"
              className="font-display text-[var(--mr-text-lg)] font-semibold tracking-tight text-[var(--mr-fg)]"
            >
              About This Edition
            </h2>

            {fullParagraphs.length > 0 ? (
              <div className="mt-2.5 max-w-[74ch] space-y-2.5 text-[var(--mr-text-sm)] leading-[1.52] text-[var(--mr-fg-secondary)] sm:space-y-3 sm:text-[var(--mr-text-base)] sm:leading-[1.62]">
                {fullParagraphs.map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {stripInlineMarkdown(para)}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--mr-muted)]">
                Structured interactive textbook with micro-blocks and summative chapter checks.
              </p>
            )}

            {book.authorBio && (
              <div className="mt-5 border-t border-[var(--mr-hairline)] pt-4">
                <p className="text-xs font-semibold text-[var(--mr-fg)]">
                  Author ·{' '}
                  <Link
                    href={`/authors/${book.authorSlug}`}
                    className="text-[var(--mr-accent)] hover:underline"
                  >
                    {book.author}
                  </Link>
                </p>
                <p className="mt-1 max-w-[74ch] text-xs leading-[1.5] text-[var(--mr-muted)] sm:text-[var(--mr-text-sm)]">
                  {book.authorBio}
                </p>
              </div>
            )}
          </div>

          {/* Dense Edition Specifications */}
          <aside
            aria-label="Edition details"
            className="border-t border-[var(--mr-hairline)] pt-4 lg:border-s lg:border-t-0 lg:ps-7 lg:pt-0"
          >
            <h3 className="font-display text-sm font-semibold text-[var(--mr-fg)]">
              Edition Details
            </h3>
            <dl className="mt-2 divide-y divide-[var(--mr-hairline)] text-xs">
              <div className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-[var(--mr-muted)]">Author</dt>
                <dd className="text-end font-medium text-[var(--mr-fg)]">
                  <Link
                    href={`/authors/${book.authorSlug}`}
                    className="hover:text-[var(--mr-accent)] hover:underline"
                  >
                    {book.author}
                  </Link>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-[var(--mr-muted)]">Subject</dt>
                <dd className="text-end font-medium text-[var(--mr-fg)]">
                  {hasSubcategory
                    ? `${book.categoryName} / ${book.subcategoryName}`
                    : book.categoryName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-[var(--mr-muted)]">Language</dt>
                <dd className="text-end font-medium text-[var(--mr-fg)]">{languageLabel}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2">
                <dt className="text-[var(--mr-muted)]">Scope</dt>
                <dd className="font-mono text-end tabular-nums text-[var(--mr-fg)]">
                  {chapters.length} ch · {totalQuestions} MCQs
                </dd>
              </div>
              {totalWords > 0 && (
                <div className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-[var(--mr-muted)]">Word Count</dt>
                  <dd className="font-mono text-end tabular-nums text-[var(--mr-fg)]">
                    {totalWords.toLocaleString('en-US')} (~{estPages}p)
                  </dd>
                </div>
              )}
              {updatedLabel && (
                <div className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-[var(--mr-muted)]">Last Updated</dt>
                  <dd className="font-mono text-end tabular-nums text-[var(--mr-fg)]">
                    {updatedLabel}
                  </dd>
                </div>
              )}
            </dl>

            {book.tags.length > 0 && (
              <div className="mt-3 border-t border-[var(--mr-hairline)] pt-3">
                <p className="text-[11px] font-semibold text-[var(--mr-muted)]">Topics</p>
                <p className="mt-1 text-xs leading-[1.5] text-[var(--mr-fg-secondary)]">
                  {book.tags.join(' · ')}
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* 5. Related Editions */}
      {related.length > 0 && (
        <div className="border-t border-[var(--mr-border)] pt-5 sm:pt-7">
          <BookCarousel
            id="related-books"
            title="Related Editions"
            subtitle="Continue exploring adjacent disciplines"
            books={related}
            viewAllHref="/categories"
          />
        </div>
      )}
    </PageShell>
  );
}
