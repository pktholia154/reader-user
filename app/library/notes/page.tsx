'use client';

import React from 'react';
import Link from 'next/link';
import { Download, Printer, Trash2 } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';

export default function NotesPage() {
  const { profile, deleteAnnotation } = useReader();

  const handleExportMarkdown = () => {
    const lines = [
      `# MegaRead Study Notes — ${profile.displayName}`,
      '',
      ...profile.annotations.flatMap((a) => [
        `## ${a.bookTitle} — ${a.chapterTitle}`,
        `> ${a.quoteText}`,
        '',
        a.noteMarkdown,
        '',
        `Link: /books/${a.bookSlug}/${a.chapterSlug}`,
        '---',
        '',
      ]),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'megaread-study-notes.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Notes' },
      ]}
    >
      <WorkspaceNav />

      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 text-start">
        <div className="space-y-1">
          <Heading as="h1" scale="3xl">
            Study Notes
          </Heading>
          <Text size="sm" tone="muted">
            Annotated excerpts ready to review or export.
          </Text>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={profile.annotations.length === 0}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)] disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)]"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print
          </button>
        </div>
      </header>

      <Divider />

      {profile.annotations.length === 0 ? (
        <div className="py-14 text-center">
          <Heading as="h2" scale="lg">
            No margin notes yet
          </Heading>
          <Text size="sm" tone="muted" className="mx-auto mt-1.5 max-w-md">
            Use “Note” inside any chapter reader to record theorems and exam reminders.
          </Text>
        </div>
      ) : (
        <div className="divide-y divide-[var(--mr-hairline)]">
          {profile.annotations.map((ann) => (
            <article key={ann.id} className="py-5 text-start">
              <div className="flex items-start justify-between gap-4">
                <Link
                  href={`/books/${ann.bookSlug}/${ann.chapterSlug}`}
                  className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
                >
                  {ann.bookTitle} · {ann.chapterTitle}
                </Link>
                <button
                  type="button"
                  onClick={() => deleteAnnotation(ann.id)}
                  aria-label="Delete study note"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-danger)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <blockquote className="mt-2.5 border-s-2 border-[var(--mr-accent)] ps-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg-secondary)]">
                “{ann.quoteText}”
              </blockquote>

              <p className="mt-2.5 text-[var(--mr-text-sm)] leading-relaxed text-[var(--mr-fg)]">
                {ann.noteMarkdown}
              </p>
            </article>
          ))}
        </div>
      )}
    </PageShell>
  );
}
