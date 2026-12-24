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
  const { profile, isBookmarked, toggleBookmark } = useReader();
  const [savedOffline, setSavedOffline] = useState(false);
  const [savingOffline, setSavingOffline] = useState(false);

  const bookmarked = isBookmarked(book.slug);
  const firstChapter = chapters[0];

  const completedCount = chapters.filter(
    (c) => profile.chaptersCompleted[`${book.id}_${c.paddedNum}`]?.section1Completed
  ).length;
  const resumeChapter =
    completedCount > 0
      ? chapters.find(
          (c) => !profile.chaptersCompleted[`${book.id}_${c.paddedNum}`]?.section1Completed
        ) ?? chapters[chapters.length - 1]
      : firstChapter;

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
    <div className="flex flex-wrap items-center gap-2">
      {resumeChapter && (
        <Link
          href={resumeChapter.canonicalPath}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mr-accent)] px-4 py-2 text-xs font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)] sm:text-[var(--mr-text-sm)]"
        >
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          {completedCount > 0 ? `Continue Ch ${resumeChapter.paddedNum}` : 'Start Reading'}
        </Link>
      )}

      <button
        type="button"
        onClick={handleSaveOffline}
        disabled={savingOffline}
        className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)] disabled:opacity-50 sm:text-[var(--mr-text-sm)]"
      >
        {savedOffline ? (
          <>
            <Check className="h-3.5 w-3.5 shrink-0 text-[var(--mr-success)]" aria-hidden="true" />
            Offline Ready
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5 shrink-0 text-[var(--mr-muted)]" aria-hidden="true" />
            {savingOffline ? 'Saving...' : 'Save Offline'}
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleToggleBookmark}
        aria-pressed={bookmarked}
        className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-[var(--mr-text-sm)] ${
          bookmarked
            ? 'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
            : 'border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-subtle)]'
        }`}
      >
        <Bookmark
          className={`h-3.5 w-3.5 shrink-0 ${bookmarked ? 'fill-current' : 'text-[var(--mr-muted)]'}`}
          aria-hidden="true"
        />
        {bookmarked ? 'Saved' : 'Bookmark'}
      </button>
    </div>
  );
}
