'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { BookMonogram } from '@/components/atoms/BookMonogram';

export default function BookmarksPage() {
  const { profile, toggleBookmark } = useReader();
  const [folderFilter, setFolderFilter] = useState('All');

  const folders = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const b of profile.bookmarks) {
      if (b.folder) set.add(b.folder);
    }
    return Array.from(set);
  }, [profile.bookmarks]);

  const visible = useMemo(() => {
    if (folderFilter === 'All') return profile.bookmarks;
    return profile.bookmarks.filter((b) => b.folder === folderFilter);
  }, [profile.bookmarks, folderFilter]);

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Bookmarks' },
      ]}
    >
      <WorkspaceNav />

      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 text-start">
        <div className="space-y-1">
          <Heading as="h1" scale="3xl">
            Bookmarks
          </Heading>
          <Text size="sm" tone="muted">
            Saved textbooks and chapter milestones.
          </Text>
        </div>
        <Text size="xs" tone="muted" tabular>
          {profile.bookmarks.length} saved
        </Text>
      </header>

      <div className="mr-no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1">
        {folders.map((f) => {
          const active = folderFilter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              aria-pressed={active}
              className={`min-h-9 shrink-0 rounded-full px-4 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                active
                  ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                  : 'bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      <Divider />

      {visible.length === 0 ? (
        <div className="py-14 text-center">
          <Heading as="h2" scale="lg">
            No bookmarks yet
          </Heading>
          <Text size="sm" tone="muted" className="mx-auto mt-1.5 max-w-md">
            Bookmark any textbook or chapter while reading to keep it ready here.
          </Text>
          <Link
            href="/categories"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)]"
          >
            Browse Categories
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--mr-hairline)]">
          {visible.map((bm) => {
            const href = bm.chapterSlug
              ? `/books/${bm.bookSlug}/${bm.chapterSlug}`
              : `/books/${bm.bookSlug}`;
            return (
              <li key={bm.id} className="flex items-center justify-between gap-4 py-3.5 text-start">
                <Link href={href} className="group flex min-w-0 flex-1 items-center gap-3.5">
                  <BookMonogram slug={bm.bookSlug} title={bm.bookTitle || bm.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                      {bm.folder} · {bm.type === 'chapter' ? 'Chapter' : 'Textbook'}
                    </p>
                    <p className="font-display truncate text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {bm.title}
                    </p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={href}
                    className="inline-flex min-h-9 items-center rounded-full bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:bg-[var(--mr-surface-hover)]"
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBookmark({
                        type: bm.type,
                        bookId: bm.bookId,
                        bookSlug: bm.bookSlug,
                        bookTitle: bm.bookTitle,
                        chapterSlug: bm.chapterSlug,
                        chapterTitle: bm.chapterTitle,
                        folder: bm.folder,
                        title: bm.title,
                      })
                    }
                    aria-label={`Remove bookmark ${bm.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
