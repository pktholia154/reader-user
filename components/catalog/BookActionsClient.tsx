'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookOpen, Check, Download } from 'lucide-react';
import type { PublicBookDto, PublicChapterDto } from '@/lib/contract/types';
import { useReader } from '@/components/providers/ReaderProvider';
import {
  listOfflineBookPacks,
  saveOfflineBookPack,
} from '@/lib/core/offline-vault';

export function BookActionsClient({
  book,
  chapters,
}: {
  book: PublicBookDto;
  chapters: PublicChapterDto[];
}) {
  const { isBookmarked, toggleBookmark } = useReader();
  const [savedOffline, setSavedOffline] = useState(false);
  const [savingOffline, setSavingOffline] = useState(false);

  const bookmarked = isBookmarked(book.slug);
  const firstChapter = chapters[0];

  useEffect(() => {
    let active = true;
    listOfflineBookPacks().then((packs) => {
      if (active) setSavedOffline(packs.some((p) => p.bookId === book.id));
    });
    return () => {
      active = false;
    };
  }, [book.id]);

  const handleSaveOffline = async () => {
    setSavingOffline(true);
    try {
      await saveOfflineBookPack(book, chapters);
      setSavedOffline(true);
    } finally {
      setSavingOffline(false);
    }
  };

  const handleToggleBookmark = async () => {
    await toggleBookmark({
      type: 'book',
      bookId: book.id,
      bookSlug: book.slug,
      bookTitle: book.title,
      folder: book.categoryName,
      title: book.title,
    });
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {firstChapter && (
        <Link
          href={firstChapter.canonicalPath}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)] whitespace-nowrap"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Start Reading
        </Link>
      )}

      <button
        type="button"
        onClick={handleSaveOffline}
        disabled={savingOffline}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)] whitespace-nowrap disabled:opacity-50"
      >
        {savedOffline ? (
          <>
            <Check className="h-4 w-4 text-[var(--mr-success)]" aria-hidden="true" />
            Saved Offline
          </>
        ) : (
          <>
            <Download className="h-4 w-4" aria-hidden="true" />
            {savingOffline ? 'Saving...' : 'Save Offline'}
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleToggleBookmark}
        aria-pressed={bookmarked}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 text-[var(--mr-text-sm)] font-semibold transition-colors whitespace-nowrap ${
          bookmarked
            ? 'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
            : 'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
        }`}
      >
        <Bookmark
          className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`}
          aria-hidden="true"
        />
        {bookmarked ? 'Saved' : 'Bookmark'}
      </button>
    </div>
  );
}
