'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Download, Trash2, Wifi, WifiOff } from 'lucide-react';
import type { PublicBookDto } from '@/lib/contract/types';
import {
  deleteOfflineBookPack,
  listOfflineBookPacks,
  saveOfflineBookPack,
  type OfflineBookPack,
} from '@/lib/core/offline-vault';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import { Divider } from '@/components/atoms/Primitives';
import { SectionHeader } from '@/components/molecules/SectionHeader';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';

interface Props {
  books: PublicBookDto[];
}

export function OfflineVaultHub({ books }: Props) {
  const isOnline = useOnlineStatus();
  const [packs, setPacks] = useState<OfflineBookPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const list = await listOfflineBookPacks();
      if (!active) return;
      setPacks(list);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const totalKb = Math.round(packs.reduce((s, p) => s + p.sizeBytes, 0) / 1024);
  const savedIds = new Set(packs.map((p) => p.bookId));

  const handleSave = async (book: PublicBookDto) => {
    setSavingId(book.id);
    try {
      await saveOfflineBookPack(book, []);
      const list = await listOfflineBookPacks();
      setPacks(list);
    } finally {
      setSavingId(null);
    }
  };

  const handleRemove = async (bookId: string) => {
    await deleteOfflineBookPack(bookId);
    const list = await listOfflineBookPacks();
    setPacks(list);
  };

  return (
    <div className="space-y-8">
      {/* Connection & storage summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-4 py-3.5 text-start sm:px-5">
        <div className="flex items-center gap-3">
          {isOnline ? (
            <Wifi className="h-5 w-5 text-[var(--mr-success)]" aria-hidden="true" />
          ) : (
            <WifiOff className="h-5 w-5 text-[var(--mr-warn)]" aria-hidden="true" />
          )}
          <div>
            <p className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
              {isOnline ? 'Connected · Ready to sync packs' : 'Offline mode · Reading from device vault'}
            </p>
            <p className="font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
              {packs.length} {packs.length === 1 ? 'pack' : 'packs'} saved · {totalKb} KB stored locally
            </p>
          </div>
        </div>
      </div>

      {/* Saved Offline Packs */}
      <section aria-labelledby="saved-packs-heading" className="space-y-4">
        <SectionHeader
          id="saved-packs-heading"
          title="Saved on This Device"
          subtitle="Instant reading without an internet connection"
        />

        {loading ? (
          <Text size="sm" tone="muted">
            Checking device vault...
          </Text>
        ) : packs.length === 0 ? (
          <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-6 py-10 text-center">
            <Heading as="h3" scale="lg">
              No offline books saved yet
            </Heading>
            <Text size="sm" tone="muted" className="mx-auto mt-1 max-w-md">
              Tap Save below on any edition to keep it ready for flights, commutes, or offline study.
            </Text>
          </div>
        ) : (
          <ul className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] divide-y divide-[var(--mr-hairline)]">
            {packs.map((pack) => (
              <li
                key={pack.bookId}
                className="flex items-center justify-between gap-4 px-4 py-3.5 text-start transition-colors hover:bg-[var(--mr-surface-subtle)]"
              >
                <Link
                  href={`/books/${pack.bookSlug}`}
                  className="group flex min-w-0 flex-1 items-center gap-3.5"
                >
                  <BookMonogram slug={pack.bookSlug} title={pack.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate text-[var(--mr-text-card)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {pack.title}
                    </p>
                    <p className="font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
                      {pack.author} · v{pack.manifestVersion} · {Math.max(1, Math.round(pack.sizeBytes / 1024))} KB
                    </p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/books/${pack.bookSlug}`}
                    className="inline-flex min-h-8 items-center rounded-lg border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] transition-colors hover:opacity-90"
                  >
                    Read
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleRemove(pack.bookId)}
                    aria-label={`Remove ${pack.title} from offline vault`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--mr-muted)] transition-colors hover:border-[var(--mr-border)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Divider />

      {/* Available to Save */}
      <section aria-labelledby="available-packs-heading" className="space-y-4">
        <SectionHeader
          id="available-packs-heading"
          title="Quick Save for Offline"
          subtitle="Download lightweight textbook packs directly to your browser"
        />

        <ul className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] divide-y divide-[var(--mr-hairline)]">
          {books.slice(0, 8).map((book) => {
            const isSaved = savedIds.has(book.id);
            const busy = savingId === book.id;
            return (
              <li
                key={book.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-start transition-colors hover:bg-[var(--mr-surface-subtle)]"
              >
                <Link
                  href={book.canonicalPath}
                  className="group flex min-w-0 flex-1 items-center gap-3.5"
                >
                  <BookMonogram
                    slug={book.slug}
                    title={book.title}
                    categorySlug={book.categorySlug}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {book.title}
                    </p>
                    <p className="truncate font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
                      {book.categoryName} · {book.chapterCount} ch · {book.estTotalMins} min
                    </p>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => void handleSave(book)}
                  disabled={busy || isSaved}
                  className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                    isSaved
                      ? 'border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-success)]'
                      : 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)] hover:bg-[var(--mr-accent-hover)]'
                  }`}
                >
                  {isSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {busy ? 'Saving...' : 'Save'}
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
