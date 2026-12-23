'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { PublicBookDto } from '@/lib/contract/types';
import { useReader } from '@/components/providers/ReaderProvider';
import { AnimatedSearchTrigger } from '@/components/molecules/AnimatedSearchTrigger';
import { BookCarousel } from '@/components/organisms/BookCarousel';
import { BookListItem } from '@/components/molecules/BookListItem';
import { SectionHeader } from '@/components/molecules/SectionHeader';
import { Divider } from '@/components/atoms/Primitives';
import { ContinueReadingIsland } from '@/components/catalog/ContinueReadingIsland';

interface CategoryChip {
  slug: string;
  label: string;
  href: string;
}

interface Props {
  books: PublicBookDto[];
  categories: CategoryChip[];
}

export function HomeCatalogView({ books, categories }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { profile } = useReader();

  const filteredBooks = useMemo(() => {
    if (selectedCategory === 'all') return books;
    return books.filter((b) => b.categorySlug === selectedCategory);
  }, [books, selectedCategory]);

  const topReadBooks = useMemo(() => {
    const list = [...filteredBooks].sort((a, b) => b.totalWords - a.totalWords);
    return list.slice(0, 12);
  }, [filteredBooks]);

  const latestBooks = useMemo(() => {
    const list = [...filteredBooks].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    return list.slice(0, 12);
  }, [filteredBooks]);

  const totalChapters = useMemo(
    () => books.reduce((sum, b) => sum + (b.chapterCount || 0), 0),
    [books]
  );

  const completedCount = useMemo(
    () => Object.values(profile.chaptersCompleted).filter((c) => c.section1Completed).length,
    [profile.chaptersCompleted]
  );

  // Strict 10-item limit for Home ListView
  const listBooks = useMemo(() => filteredBooks.slice(0, 10), [filteredBooks]);

  const searchPrompts = useMemo(() => {
    const prompts: string[] = [];
    for (const b of books.slice(0, 3)) {
      prompts.push(`Search ${b.title}...`);
    }
    if (categories.length > 0) {
      prompts.push(
        `Explore ${categories
          .slice(0, 3)
          .map((c) => c.label)
          .join(', ')}...`
      );
    }
    prompts.push('Search textbooks, authors, or chapters...');
    return prompts;
  }, [books, categories]);

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Top Search & Editorial Value Line */}
      <section className="space-y-3 text-start">
        <h1 className="sr-only">MegaRead — Interactive Digital Textbooks</h1>

        <AnimatedSearchTrigger href="/search" LinkComponent={Link} prompts={searchPrompts} />

        <p className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
          Calm, distraction-free digital textbooks with typeset KaTeX math, interactive diagrams, offline packs, and chapter mastery checks.
        </p>

        {/* Split Overview Row: Compact Stat Cards + Continue / Recent Activity */}
        <div className="grid gap-3 pt-1 lg:grid-cols-12">
          <dl className="grid grid-cols-3 gap-2.5 lg:col-span-7">
            <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-3">
              <dt className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">Editions</dt>
              <dd className="font-mono mt-0.5 text-[18px] font-semibold tabular-nums text-[var(--mr-fg)] sm:text-[20px]">
                {books.length}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-3">
              <dt className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">Chapters</dt>
              <dd className="font-mono mt-0.5 text-[18px] font-semibold tabular-nums text-[var(--mr-fg)] sm:text-[20px]">
                {totalChapters}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-3">
              <dt className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">Completed</dt>
              <dd className="font-mono mt-0.5 text-[18px] font-semibold tabular-nums text-[var(--mr-accent)] sm:text-[20px]">
                {completedCount}
              </dd>
            </div>
          </dl>

          <div className="lg:col-span-5">
            <ContinueReadingIsland fallbackBook={topReadBooks[0]} />
          </div>
        </div>

        {/* Interactive Categories Filter Strip */}
        <div
          role="group"
          aria-label="Filter home by category"
          className="mr-no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            aria-pressed={selectedCategory === 'all'}
            className={`inline-flex min-h-9 shrink-0 items-center rounded-lg border px-3 text-[var(--mr-text-xs)] font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                aria-pressed={active}
                className={`inline-flex min-h-9 shrink-0 items-center rounded-lg border px-3 text-[var(--mr-text-xs)] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                    : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
          <Link
            href="/categories"
            className="inline-flex min-h-9 shrink-0 items-center rounded-lg px-2.5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline whitespace-nowrap"
          >
            All Categories →
          </Link>
        </div>
      </section>

      {filteredBooks.length === 0 ? (
        <section className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-12 text-center">
          <p className="font-display text-[var(--mr-text-lg)] font-semibold text-[var(--mr-fg)]">
            {selectedCategory === 'all'
              ? 'No published textbooks yet'
              : 'No published editions in this category yet'}
          </p>
          <p className="mt-1.5 text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
            {selectedCategory === 'all'
              ? 'Published books from your catalog will appear here automatically.'
              : 'Try another discipline or view all published editions.'}
          </p>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="mt-4 inline-flex min-h-9 items-center rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] hover:bg-[var(--mr-accent-hover)]"
            >
              Show all editions
            </button>
          )}
        </section>
      ) : (
        <>
          {/* Carousel 1: Top Read */}
          <BookCarousel
            id="carousel-top-read"
            title="Top Read"
            subtitle="Most studied academic editions"
            books={topReadBooks}
            viewAllHref="/categories"
          />

          <Divider />

          {/* Carousel 2: Latest Editions */}
          <BookCarousel
            id="carousel-latest"
            title="Latest Editions"
            subtitle="Newly updated chapters & exams"
            books={latestBooks}
            viewAllHref="/explore"
          />

          <Divider />

          {/* ListView (strictly limited to 10 items) */}
          <section aria-labelledby="home-list-heading" className="space-y-4">
            <SectionHeader
              id="home-list-heading"
              title="Library Highlights"
              subtitle={`Showing ${listBooks.length} of ${filteredBooks.length} editions`}
              action={
                <Link
                  href="/explore"
                  className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
                >
                  Browse all
                </Link>
              }
            />

            <div className="divide-y divide-[var(--mr-border)] rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2 py-1 sm:px-2.5">
              {listBooks.map((book) => (
                <BookListItem key={book.id} book={book} LinkComponent={Link} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
