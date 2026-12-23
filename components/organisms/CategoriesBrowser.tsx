'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Info, LayoutGrid, List } from 'lucide-react';
import type { PublicBookDto, TaxonomyLang } from '@/lib/contract/types';
import { BookGridItem } from '@/components/molecules/BookGridItem';
import { BookListItem } from '@/components/molecules/BookListItem';
import { Divider } from '@/components/atoms/Primitives';
import { SectionHeader } from '@/components/molecules/SectionHeader';

interface Props {
  taxonomies: TaxonomyLang[];
  books: PublicBookDto[];
}

export function CategoriesBrowser({ taxonomies, books }: Props) {
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [aboutOpen, setAboutOpen] = useState(false);

  const allCategories = useMemo(() => {
    const out: Array<{
      id: string;
      slug: string;
      name: string;
      langCode: string;
      langName: string;
      desc: string;
      count: number;
    }> = [];
    for (const lang of taxonomies) {
      if (selectedLang !== 'all' && lang.langCode !== selectedLang) continue;
      for (const cat of lang.categories) {
        const count = books.filter(
          (b) => b.language === lang.langCode && b.categorySlug === cat.slug
        ).length;
        out.push({
          id: `${lang.langCode}-${cat.id}`,
          slug: cat.slug,
          name: cat.name,
          langCode: lang.langCode,
          langName: lang.nativeName || lang.name,
          desc: cat.seoDesc,
          count,
        });
      }
    }
    return out;
  }, [taxonomies, books, selectedLang]);

  const visibleBooks = useMemo(() => {
    return books.filter((b) => {
      if (selectedLang !== 'all' && b.language !== selectedLang) return false;
      if (selectedCat !== 'all' && b.categorySlug !== selectedCat) return false;
      return true;
    });
  }, [books, selectedLang, selectedCat]);

  return (
    <div className="space-y-7">
      {/* Language filter + layout toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="mr-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedLang('all');
              setSelectedCat('all');
            }}
            aria-pressed={selectedLang === 'all'}
            className={`min-h-9 shrink-0 rounded-lg border px-3.5 text-[var(--mr-text-xs)] font-semibold transition-colors whitespace-nowrap ${
              selectedLang === 'all'
                ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
            }`}
          >
            All Languages
          </button>
          {taxonomies.map((t) => {
            const active = selectedLang === t.langCode;
            return (
              <button
                key={t.langCode}
                type="button"
                onClick={() => {
                  setSelectedLang(t.langCode);
                  setSelectedCat('all');
                }}
                aria-pressed={active}
                className={`min-h-9 shrink-0 rounded-lg border px-3.5 text-[var(--mr-text-xs)] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                    : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
                }`}
              >
                {t.nativeName || t.name}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Book display mode"
          className="inline-flex items-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-0.5"
        >
          <button
            type="button"
            onClick={() => setView('grid')}
            aria-pressed={view === 'grid'}
            aria-label="Grid view"
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
              view === 'grid'
                ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)]'
                : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            aria-pressed={view === 'list'}
            aria-label="List view"
            className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
              view === 'list'
                ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)]'
                : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Discipline cards (12px radius, crisp 1px borders) */}
      <section aria-labelledby="categories-grid-heading" className="space-y-4">
        <SectionHeader
          id="categories-grid-heading"
          title="Disciplines"
          action={
            selectedCat !== 'all' ? (
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
              >
                Show all
              </button>
            ) : (
              <Link
                href="/subjects"
                className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
              >
                Full directory
              </Link>
            )
          }
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allCategories.map((cat) => {
            const active = selectedCat === cat.slug;
            return (
              <div
                key={cat.id}
                className={`flex flex-col justify-between rounded-xl border p-4 text-start transition-colors ${
                  active
                    ? 'border-[var(--mr-accent)] bg-[var(--mr-accent-soft)]'
                    : 'border-[var(--mr-border)] bg-[var(--mr-surface)] hover:bg-[var(--mr-surface-subtle)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCat(active ? 'all' : cat.slug)}
                  aria-pressed={active}
                  className="text-start"
                >
                  <p className="font-mono text-[var(--mr-text-xs)] font-medium text-[var(--mr-accent)] tabular-nums">
                    {cat.langName} · {cat.count} {cat.count === 1 ? 'book' : 'books'}
                  </p>
                  <h3 className="font-display mt-1 text-[var(--mr-text-card)] font-semibold leading-snug text-[var(--mr-fg)]">
                    {cat.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[var(--mr-text-xs)] leading-relaxed text-[var(--mr-muted)]">
                    {cat.desc}
                  </p>
                </button>
                <div className="mt-3 flex items-center justify-end">
                  <Link
                    href={`/subjects/${cat.langCode}/${cat.slug}`}
                    className="inline-flex items-center gap-1 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
                  >
                    Open hub
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Divider />

      {/* Filtered Editions */}
      <section aria-labelledby="categories-books-heading" className="space-y-4">
        <SectionHeader
          id="categories-books-heading"
          title="Matching Editions"
          subtitle={`${visibleBooks.length} ${visibleBooks.length === 1 ? 'volume' : 'volumes'}`}
        />

        {visibleBooks.length === 0 ? (
          <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-10 text-center">
            <p className="font-display text-[var(--mr-text-card)] font-semibold text-[var(--mr-fg)]">
              No published editions in this selection yet
            </p>
            <p className="mt-1 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              Select another discipline or view all languages to browse available volumes.
            </p>
          </div>
        ) : view === 'grid' ? (
          <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3.5 sm:gap-y-6 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
            {visibleBooks.map((book) => (
              <BookGridItem key={book.id} book={book} LinkComponent={Link} />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-[var(--mr-border)] rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2 py-1 sm:px-2.5">
            {visibleBooks.map((book) => (
              <BookListItem key={book.id} book={book} LinkComponent={Link} showSummary />
            ))}
          </div>
        )}
      </section>

      {/* Collapsible Info / About Block */}
      <section className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)]">
        <button
          type="button"
          onClick={() => setAboutOpen((v) => !v)}
          aria-expanded={aboutOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)]/60 rounded-xl"
        >
          <span className="inline-flex items-center gap-2">
            <Info className="h-4 w-4 text-[var(--mr-accent)]" aria-hidden="true" />
            About the MegaRead Catalog
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--mr-muted)] transition-transform ${
              aboutOpen ? 'rotate-180 text-[var(--mr-accent)]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {aboutOpen && (
          <div className="border-t border-[var(--mr-border)] px-4 py-3.5 text-start text-[var(--mr-text-sm)] leading-relaxed text-[var(--mr-fg-secondary)]">
            Every edition is organized into focused chapters pairing structured reading blocks (typeset KaTeX math, worked examples, and interactive visual diagrams) with summative mastery checks and offline pack support.
          </div>
        )}
      </section>
    </div>
  );
}
