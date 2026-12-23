'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import { ProgressBar } from '@/components/atoms/Primitives';
import type { PublicBookDto } from '@/lib/contract/types';

export function ContinueReadingIsland({
  fallbackBook,
}: {
  fallbackBook?: PublicBookDto;
}) {
  const { profile } = useReader();
  const entries = Object.values(profile.chaptersCompleted);

  if (entries.length === 0) {
    const href = fallbackBook ? fallbackBook.canonicalPath : '/categories';
    const label = fallbackBook ? 'Start Reading' : 'Browse Library';
    const title = fallbackBook ? fallbackBook.title : 'Explore All Subjects';
    const sub = fallbackBook
      ? `${fallbackBook.categoryName} · ${fallbackBook.chapterCount} ch`
      : 'Pick a textbook and open any chapter to start reading';

    return (
      <Link
        href={href}
        className="group flex h-full items-center gap-3.5 rounded-xl border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] p-3.5 text-start transition-colors hover:border-[var(--mr-accent)]"
      >
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]">
          <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-mono text-[11.5px] font-medium text-[var(--mr-accent)]">
            {label}
          </p>
          <p className="font-display truncate text-[var(--mr-text-card)] font-semibold leading-snug text-[var(--mr-fg)]">
            {title}
          </p>
          <p className="truncate text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
            {sub}
          </p>
        </div>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-[var(--mr-accent)] transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
          aria-hidden="true"
        />
      </Link>
    );
  }

  const latest = [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  if (!latest) return null;

  const title = latest.bookSlug
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');

  return (
    <Link
      href={`/books/${latest.bookSlug}/${latest.chapterSlug}`}
      className="group flex h-full items-center gap-3.5 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-3.5 text-start transition-colors hover:border-[var(--mr-accent-border)] hover:bg-[var(--mr-surface-subtle)]"
    >
      <BookMonogram slug={latest.bookSlug} title={title} size="sm" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-mono text-[11.5px] font-medium text-[var(--mr-accent)]">
          Continue · Ch {latest.paddedNum}
        </p>
        <p className="font-display truncate text-[var(--mr-text-card)] font-semibold leading-snug text-[var(--mr-fg)]">
          {title}
        </p>
        <ProgressBar value={latest.lastScrollPct || 100} label="Chapter reading progress" />
      </div>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--mr-accent)] rtl:rotate-180"
        aria-hidden="true"
      />
    </Link>
  );
}
