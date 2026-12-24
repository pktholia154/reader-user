import React from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getBookChapters,
  getChapterPayload,
  getPublishedBooks,
  lookupRedirect,
} from '@/lib/data/catalog-service';
import { MicroBlockRenderer } from '@/components/reader/MicroBlockRenderer';
import { ReaderShell } from '@/components/reader/ReaderShell';
import { SummativeQuizEngine } from '@/components/reader/SummativeQuizEngine';
import { ChapterSectionTabs } from '@/components/reader/ChapterSectionTabs';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { headingAnchorId } from '@/lib/reader/themeAndSvg';
import type { NormalizedMcq } from '@/lib/reader/normalizeChapter';
import { Breadcrumb } from '@/components/molecules/Breadcrumb';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const books = await getPublishedBooks();
    const params: Array<{ slug: string; chapterSlug: string }> = [];
    for (const book of books) {
      const chapters = await getBookChapters(book.id, book.slug, book.manifestPath);
      for (const ch of chapters) {
        params.push({ slug: book.slug, chapterSlug: ch.fullSlug });
        if (params.length >= 100) return params;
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
  params: Promise<{ slug: string; chapterSlug: string }>;
}): Promise<Metadata> {
  const { slug, chapterSlug } = await params;
  const resolved = await getChapterPayload(slug, chapterSlug);
  if (!resolved) {
    return { title: 'Chapter Not Found', robots: { index: false, follow: false } };
  }
  const { book, chapter } = resolved;
  return {
    title: `Ch ${chapter.paddedNum}: ${chapter.title} — ${book.title}`,
    description: chapter.summary || book.shortDescription,
    alternates: { canonical: chapter.canonicalPath },
    openGraph: {
      type: 'article',
      url: absoluteUrl(chapter.canonicalPath),
      title: `${chapter.title} · ${book.title}`,
      description: chapter.summary || book.shortDescription,
      images: [`/api/og/book/${book.slug}`],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${chapter.title} · ${book.title}`,
      description: chapter.summary || book.shortDescription,
      images: [`/api/og/book/${book.slug}`],
    },
  };
}

export default async function ChapterReaderPage({
  params,
}: {
  params: Promise<{ slug: string; chapterSlug: string }>;
}) {
  const { slug, chapterSlug } = await params;

  const redirectRec = await lookupRedirect(`/books/${slug}/${chapterSlug}`);
  if (redirectRec && redirectRec.toPath !== `/books/${slug}/${chapterSlug}`) {
    permanentRedirect(redirectRec.toPath);
  }

  const resolved = await getChapterPayload(slug, chapterSlug);
  if (!resolved) {
    notFound();
  }

  const { book, chapter, chapters, payload } = resolved;

  if (chapterSlug !== chapter.fullSlug) {
    permanentRedirect(chapter.canonicalPath);
  }

  const idx = chapters.findIndex((c) => c.paddedNum === chapter.paddedNum);
  const prevChapter = idx > 0 ? chapters[idx - 1] : null;
  const nextChapter = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  const normalizedBlocks = payload.normalizedBlocks || [];
  const headings = normalizedBlocks
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => {
      const k = b.k.toLowerCase();
      return k === 'h2' || k === 'h3';
    })
    .map(({ b, i }) => ({
      id: b.id || headingAnchorId(b.t || '', i),
      text: b.t || `Section ${i + 1}`,
    }));

  const normalizedQuestions: NormalizedMcq[] =
    payload.normalizedQuestions && payload.normalizedQuestions.length > 0
      ? payload.normalizedQuestions
      : payload.questions.map((q) => ({
          id: q.id,
          stim: [{ k: 'p', t: q.prompt }],
          opts: q.options,
          a: q.a,
          expBlocks: q.expBlocks.map((b) => ({
            id: b.id,
            k: b.kind || 'p',
            t: b.text || b.title || '',
            sub: b.subtitle,
            c: b.caption,
          })),
          diff: q.diff,
          topic: q.topic,
        }));

  return (
    <>
      <JsonLdGraph
        graph={[
          {
            '@type': ['Article', 'LearningResource'],
            headline: chapter.title,
            description: chapter.summary,
            author: { '@type': 'Person', name: book.author },
            inLanguage: book.language,
            isPartOf: {
              '@type': 'Book',
              name: book.title,
              url: absoluteUrl(book.canonicalPath),
            },
            educationalUse: 'Self-study and summative assessment',
            isAccessibleForFree: chapter.isFreePreview,
            url: absoluteUrl(chapter.canonicalPath),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              {
                '@type': 'ListItem',
                position: 2,
                name: book.title,
                item: absoluteUrl(book.canonicalPath),
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: `Chapter ${chapter.paddedNum}: ${chapter.title}`,
                item: absoluteUrl(chapter.canonicalPath),
              },
            ],
          },
        ]}
      />

      <ReaderShell
        book={book}
        chapter={chapter}
        chapters={chapters}
        headings={headings}
        prevChapter={prevChapter}
        nextChapter={nextChapter}
      >
        <header className="mb-5 border-b border-[var(--mr-border)] pb-4 text-start sm:mb-7 sm:pb-6">
          <div className="px-3 sm:px-0">
            <Breadcrumb
              LinkComponent={Link}
              items={[
                { label: 'Home', href: '/' },
                { label: book.title, href: book.canonicalPath },
                { label: `Ch ${chapter.paddedNum}` },
              ]}
            />

            <Text size="xs" tone="accent" weight="semibold" className="mt-3 font-mono tabular-nums uppercase tracking-wider sm:mt-4">
              Chapter {chapter.paddedNum} · {book.categoryName} · {chapter.estReadMins} min
            </Text>
            <Heading as="h1" scale="3xl" className="mt-1">
              {chapter.title}
            </Heading>
            <Text size="xs" tone="muted" className="mt-1.5 font-mono tabular-nums sm:mt-2">
              By{' '}
              <Link
                href={`/authors/${book.authorSlug}`}
                className="font-sans font-semibold text-[var(--mr-fg)] hover:text-[var(--mr-accent)] hover:underline"
              >
                {book.author}
              </Link>{' '}
              · {normalizedQuestions.length} Questions
            </Text>
          </div>

          {chapter.summary && (
            <div className="mt-4 rounded-none border-x-0 border-y border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-3 py-2.5 sm:mt-5 sm:rounded-xl sm:border sm:px-5 sm:py-3.5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                Chapter Overview
              </p>
              <p className="mt-1 text-[var(--mr-text-sm)] leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]">
                {chapter.summary}
              </p>
            </div>
          )}
        </header>

        <ChapterSectionTabs
          questionCount={normalizedQuestions.length}
          section1={
            <MicroBlockRenderer
              blocks={payload.blocks}
              normalizedBlocks={normalizedBlocks}
              chapterKey={`${book.id}_${chapter.paddedNum}`}
            />
          }
          section2={
            <SummativeQuizEngine
              bookId={book.id}
              bookSlug={book.slug}
              bookTitle={book.title}
              paddedNum={chapter.paddedNum}
              chapterSlug={chapter.fullSlug}
              chapterTitle={chapter.title}
              questions={normalizedQuestions}
            />
          }
        />
      </ReaderShell>
    </>
  );
}
