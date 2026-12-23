import React from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getChapterPayload, lookupRedirect } from '@/lib/data/catalog-service';
import { MicroBlockRenderer } from '@/components/reader/MicroBlockRenderer';
import { ReaderShell } from '@/components/reader/ReaderShell';
import { SummativeQuizEngine } from '@/components/reader/SummativeQuizEngine';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { headingAnchorId } from '@/lib/reader/themeAndSvg';
import type { NormalizedMcq } from '@/lib/reader/normalizeChapter';
import { Breadcrumb } from '@/components/molecules/Breadcrumb';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';

export const revalidate = 60;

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
              url: `https://megaread.app${book.canonicalPath}`,
            },
            educationalUse: 'Self-study and summative assessment',
            isAccessibleForFree: chapter.isFreePreview,
            url: `https://megaread.app${chapter.canonicalPath}`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://megaread.app/' },
              {
                '@type': 'ListItem',
                position: 2,
                name: book.title,
                item: `https://megaread.app${book.canonicalPath}`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: `Chapter ${chapter.paddedNum}: ${chapter.title}`,
                item: `https://megaread.app${chapter.canonicalPath}`,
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
        <header className="mb-7 border-b border-[var(--mr-border)] pb-6 text-start">
          <Breadcrumb
            LinkComponent={Link}
            items={[
              { label: 'Home', href: '/' },
              { label: book.title, href: book.canonicalPath },
              { label: `Ch ${chapter.paddedNum}` },
            ]}
          />

          <Text size="xs" tone="accent" weight="semibold" className="mt-4 font-mono tabular-nums uppercase tracking-wider">
            Chapter {chapter.paddedNum} · {book.categoryName} · {chapter.estReadMins} min
          </Text>
          <Heading as="h1" scale="3xl" className="mt-1.5">
            {chapter.title}
          </Heading>
          <Text size="xs" tone="muted" className="mt-2 font-mono tabular-nums">
            By{' '}
            <Link
              href={`/authors/${book.authorSlug}`}
              className="font-sans font-semibold text-[var(--mr-fg)] hover:text-[var(--mr-accent)] hover:underline"
            >
              {book.author}
            </Link>{' '}
            · {normalizedQuestions.length} Questions
          </Text>

          {chapter.summary && (
            <div className="mt-5 rounded-xl border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-4 py-3.5 sm:px-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                Chapter Overview
              </p>
              <p className="mt-1 text-[var(--mr-text-sm)] leading-[1.6] text-[var(--mr-fg)]">
                {chapter.summary}
              </p>
            </div>
          )}
        </header>

        <MicroBlockRenderer
          blocks={payload.blocks}
          normalizedBlocks={normalizedBlocks}
          chapterKey={`${book.id}_${chapter.paddedNum}`}
        />

        <SummativeQuizEngine
          bookId={book.id}
          bookSlug={book.slug}
          bookTitle={book.title}
          paddedNum={chapter.paddedNum}
          chapterSlug={chapter.fullSlug}
          chapterTitle={chapter.title}
          questions={normalizedQuestions}
        />
      </ReaderShell>
    </>
  );
}
