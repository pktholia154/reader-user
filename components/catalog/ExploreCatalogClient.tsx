'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import type { PublicBookDto } from '@/lib/contract/types';
import { BookGridItem } from '@/components/molecules/BookGridItem';
import { BookListItem } from '@/components/molecules/BookListItem';
import { Divider } from '@/components/atoms/Primitives';

interface Props {
  books: PublicBookDto[];
}

export function ExploreCatalogClient({ books }: Props) {
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const languages = useMemo(() => {
    const set = new Set(books.map((b) => b.language));
    return ['all', ...Array.from(set)];
  }, [books]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of books) {
      map.set(b.categorySlug, b.categoryName);
    }
    return [{ slug: 'all', name: 'All Subjects' }, ...Array.from(map, ([slug, name]) => ({ slug, name }))];
  }, [books]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (lang !== 'all' && b.language !== lang) return false;
      if (category !== 'all' && b.categorySlug !== category) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.categoryName.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q)
      );
    });
  }, [books, query, lang, category]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mr-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, author, or subject..."
              aria-label="Filter textbooks"
              className="min-h-11 w-full rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] ps-10 pe-10 text-[var(--mr-text-sm)] text-[var(--mr-fg)] placeholder:text-[var(--mr-muted)] transition-colors focus:border-[var(--mr-accent)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute end-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--mr-muted)] hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Layout view"
            className="inline-flex items-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setView('grid')}
              aria-pressed={view === 'grid'}
              aria-label="Grid view"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                view === 'grid'
                  ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)] border border-[var(--mr-border)]'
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
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                view === 'list'
                  ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)] border border-[var(--mr-border)]'
                  : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mr-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setCategory(cat.slug)}
                aria-pressed={active}
                className={`inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-lg border px-3 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                  active
                    ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                    : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--mr-text-xs)]">
          <div className="flex items-center gap-1.5">
            {languages.map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={active}
                  className={`min-h-8 whitespace-nowrap rounded-lg border px-2.5 font-mono font-semibold uppercase transition-colors ${
                    active
                      ? 'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                      : 'border-transparent text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
                  }`}
                >
                  {code === 'all' ? 'All Languages' : code}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-[var(--mr-muted)] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'volume' : 'volumes'}
          </p>
        </div>
      </div>

      <Divider />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-12 text-center">
          <p className="font-display text-[var(--mr-text-lg)] font-semibold text-[var(--mr-fg)]">
            No matching textbooks found
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLang('all');
              setCategory('all');
            }}
            className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
          >
            Reset filters
          </button>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 sm:gap-x-3.5 sm:gap-y-6 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
          {filtered.map((book) => (
            <BookGridItem key={book.id} book={book} LinkComponent={Link} />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2 divide-y divide-[var(--mr-hairline)] sm:px-3">
          {filtered.map((book) => (
            <BookListItem key={book.id} book={book} LinkComponent={Link} showSummary />
          ))}
        </div>
      )}
    </div>
  );
}
