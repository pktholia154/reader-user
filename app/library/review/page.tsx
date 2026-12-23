'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';

export default function MistakeReviewPage() {
  const { profile, reviewMistakeCard } = useReader();
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [clearedXpBanner, setClearedXpBanner] = useState<number | null>(null);

  const cards = profile.mistakeBank;

  const handleGrade = async (cardId: string, quality: number) => {
    const gained = await reviewMistakeCard(cardId, quality);
    if (gained > 0) {
      setClearedXpBanner(gained);
      setTimeout(() => setClearedXpBanner(null), 2600);
    }
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  };

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Review' },
      ]}
    >
      <WorkspaceNav />

      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 text-start">
        <div className="space-y-1">
          <Heading as="h1" scale="3xl">
            Spaced-Repetition Review
          </Heading>
          <Text size="sm" tone="muted">
            Missed summative questions scheduled with SM-2 intervals. Clear cards to earn +15 XP.
          </Text>
        </div>
        <Text size="xs" tone="muted" tabular>
          {cards.length} active · {profile.mistakesClearedTotal} cleared
        </Text>
      </header>

      <Divider />

      {clearedXpBanner !== null && (
        <div
          role="status"
          className="mt-5 rounded-2xl bg-[var(--mr-accent-soft)] px-4 py-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)]"
        >
          Recall verified. +{clearedXpBanner} XP awarded and next SM-2 interval extended.
        </div>
      )}

      {cards.length === 0 ? (
        <div className="py-14 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--mr-success)]" aria-hidden="true" />
          <Heading as="h2" scale="lg" className="mt-3">
            Your review queue is clear
          </Heading>
          <Text size="sm" tone="muted" className="mx-auto mt-1.5 max-w-md">
            Questions missed during chapter assessments appear here for targeted spaced repetition.
          </Text>
          <Link
            href="/categories"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)]"
          >
            Explore Textbooks
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[var(--mr-hairline)]">
          {cards.map((card) => {
            const chosen = selectedMap[card.id];
            const answered = typeof chosen === 'number';
            const isCorrect = chosen === card.correctIndex;

            return (
              <article key={card.id} className="py-6 text-start">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                  <span>
                    {card.bookTitle} · {card.topic} · {card.diff}
                  </span>
                  <span className="tabular-nums">
                    Interval {card.intervalDays}d · EF {card.easeFactor} · Streak {card.consecutiveCorrect}
                  </span>
                </div>

                <p className="mt-3 text-[var(--mr-text-base)] font-medium leading-relaxed text-[var(--mr-fg)]">
                  {card.prompt}
                </p>

                <div className="mt-4 grid gap-2">
                  {card.options.map((opt, idx) => {
                    const picked = chosen === idx;
                    const right = answered && idx === card.correctIndex;
                    const wrong = answered && picked && idx !== card.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedMap((p) => ({ ...p, [card.id]: idx }))}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-2.5 text-start text-[var(--mr-text-sm)] transition-colors ${
                          right
                            ? 'bg-[var(--mr-success)]/15 font-medium text-[var(--mr-fg)]'
                            : wrong
                              ? 'bg-[var(--mr-danger)]/15 font-medium text-[var(--mr-fg)]'
                              : 'bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                        }`}
                      >
                        <span className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)] tabular-nums">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="mt-4 space-y-3 border-t border-[var(--mr-hairline)] pt-4">
                    <p className="text-[var(--mr-text-sm)] text-[var(--mr-fg-secondary)]">
                      <strong
                        className="me-2"
                        style={{ color: isCorrect ? 'var(--mr-success)' : 'var(--mr-danger)' }}
                      >
                        {isCorrect ? 'Correct recall:' : 'Needs reinforcement:'}
                      </strong>
                      {card.explanation}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleGrade(card.id, 1)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Again (1d)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGrade(card.id, 4)}
                        className="inline-flex min-h-10 items-center rounded-full bg-[var(--mr-success)] px-4 text-[var(--mr-text-xs)] font-semibold text-white"
                      >
                        Good (+15 XP)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleGrade(card.id, 5)}
                        className="inline-flex min-h-10 items-center rounded-full bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)]"
                      >
                        Easy (+15 XP)
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
