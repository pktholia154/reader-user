'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import type { PublicBookDto } from '@/lib/contract/types';
import { BookListItem } from '@/components/molecules/BookListItem';
import { Divider } from '@/components/atoms/Primitives';

interface Props {
  books: PublicBookDto[];
  initialQuery?: string;
}

export function SearchExperience({ books, initialQuery = '' }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [langFilter, setLangFilter] = useState<string>('all');

  const availableLanguages = useMemo(() => {
    const langs = Array.from(new Set(books.map((b) => b.language).filter(Boolean)));
    return ['all', ...langs];
  }, [books]);

  const suggestedQueries = useMemo(() => {
    const terms = new Set<string>();
    for (const book of books) {
      if (book.title) terms.add(book.title);
      if (book.categoryName) terms.add(book.categoryName);
      if (book.author) terms.add(book.author);
      for (const tag of book.tags) {
        if (tag && tag.length <= 28) terms.add(tag);
      }
      if (terms.size >= 8) break;
    }
    return Array.from(terms).slice(0, 8);
  }, [books]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      if (langFilter !== 'all' && book.language !== langFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.subtitle.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.categoryName.toLowerCase().includes(q) ||
        book.shortDescription.toLowerCase().includes(q) ||
        book.tags.some((t) => t.toLowerCase().includes(q)) ||
        (book.searchKeywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [books, query, langFilter]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mr-accent)]"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search textbooks, authors, chapters, or topics..."
            aria-label="Search textbooks"
            className="min-h-12 w-full rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] ps-11 pe-11 text-[var(--mr-text-base)] text-[var(--mr-fg)] placeholder:text-[var(--mr-muted)] transition-colors focus:border-[var(--mr-accent)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute end-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--mr-muted)] hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Language & quick suggestion row */}
        <div className="mr-no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {availableLanguages.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLangFilter(code)}
              aria-pressed={langFilter === code}
              className={`min-h-8 shrink-0 whitespace-nowrap rounded-lg border px-3 font-mono text-[var(--mr-text-xs)] font-semibold uppercase transition-colors ${
                langFilter === code
                  ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                  : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]'
              }`}
            >
              {code === 'all' ? 'All' : code}
            </button>
          ))}
          {suggestedQueries.length > 0 && (
            <span className="h-4 w-px shrink-0 bg-[var(--mr-border)]" aria-hidden="true" />
          )}
          {suggestedQueries.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setQuery(term)}
              className="min-h-8 shrink-0 whitespace-nowrap rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3 text-[var(--mr-text-xs)] font-medium text-[var(--mr-fg-secondary)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
        <p role="status" className="font-mono tabular-nums">
          {results.length} {results.length === 1 ? 'result' : 'results'}
          {query.trim() ? ` for “${query.trim()}”` : ''}
        </p>
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="font-semibold text-[var(--mr-accent)] hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      <Divider />

      {results.length === 0 ? (
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-12 text-center">
          <p className="font-display text-[var(--mr-text-lg)] font-semibold text-[var(--mr-fg)]">
            No matching books
          </p>
          <p className="mt-1 text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
            Try clearing your search or filtering by another language or subject.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2 divide-y divide-[var(--mr-hairline)] sm:px-3">
          {results.map((book) => (
            <BookListItem key={book.id} book={book} LinkComponent={Link} showSummary />
          ))}
        </div>
      )}
    </div>
  );
}
