'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  List,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { SummativeQuestion } from '@/lib/contract/types';
import type { SummativeAttemptResult } from '@/lib/core/gamification';
import type { NormalizedMcq, NormalizedMicroBlock } from '@/lib/reader/normalizeChapter';
import { usePersistedAttempts } from '@/lib/reader/usePersistedAttempts';
import { useReader } from '@/components/providers/ReaderProvider';
import { McqCard } from './McqCard';
import { MicroBlockRendererV2 } from './MicroBlockRendererV2';

export interface SummativeQuizEngineProps {
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  paddedNum: string;
  chapterSlug: string;
  chapterTitle: string;
  questions: NormalizedMcq[];
}

function flattenBlocksText(blocks: NormalizedMicroBlock[]): string {
  return blocks
    .map((b) => b.t || b.sub || (b.items ? b.items.join(' ') : ''))
    .filter(Boolean)
    .join('\n\n');
}

export function SummativeQuizEngine({
  bookId,
  bookSlug,
  bookTitle,
  paddedNum,
  chapterSlug,
  chapterTitle,
  questions,
}: SummativeQuizEngineProps) {
  const { profile, theme, recordQuizResult } = useReader();
  const storageKey = `mr:s2_attempts:${bookId}_${paddedNum}`;

  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [viewMode, setViewMode] = useState<'focus' | 'list'>('focus');
  const [activeIndex, setActiveIndex] = useState(0);

  const {
    attempts: practiceAnswers,
    selectOption: selectPracticeOption,
    retryQuestion: retryPracticeQuestion,
    resetAll: resetPracticeAnswers,
  } = usePersistedAttempts(storageKey);

  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [examResult, setExamResult] = useState<SummativeAttemptResult | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const answers = mode === 'practice' ? practiceAnswers : examAnswers;

  useEffect(() => {
    if (mode !== 'exam' || examResult) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [mode, examResult]);

  const scoreStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of questions) {
      const chosen = answers[q.id];
      if (chosen !== undefined) {
        answered++;
        if (chosen === q.a) correct++;
      }
    }
    return { answered, correct, total: questions.length };
  }, [answers, questions]);

  if (questions.length === 0) return null;

  const safeActiveIdx = Math.min(activeIndex, questions.length - 1);
  const progressPct = Math.round((scoreStats.answered / questions.length) * 100);
  const showGradedState = mode === 'practice' || Boolean(examResult);

  const handleSelectOption = (qId: string, optIndex: number) => {
    if (examResult) return;
    if (mode === 'practice') {
      selectPracticeOption(qId, optIndex);
    } else {
      setExamAnswers((prev) => ({ ...prev, [qId]: optIndex }));
    }
  };

  const handleRetryQuestion = (qId: string) => {
    if (examResult) return;
    if (mode === 'practice') {
      retryPracticeQuestion(qId);
    } else {
      setExamAnswers((prev) => {
        const next = { ...prev };
        delete next[qId];
        return next;
      });
    }
  };

  const handleReset = (nextMode: 'practice' | 'exam') => {
    setMode(nextMode);
    if (nextMode === 'practice') {
      resetPracticeAnswers();
    } else {
      setExamAnswers({});
    }
    setExamResult(null);
    setElapsedSec(0);
    setErrorMsg(null);
    setActiveIndex(0);
  };

  const handleJumpTo = (idx: number) => {
    setActiveIndex(idx);
    if (viewMode === 'list') {
      const targetId = questions[idx]?.id;
      if (targetId) {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleSubmitExam = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/attempts/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookSlug,
          paddedNum,
          answers,
          streakDays: profile.streakCurrent,
          isFirstPerfect:
            (profile.chaptersCompleted[`${bookId}_${paddedNum}`]?.bestScore || 0) < 100,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not grade assessment.');
      }
      const result = data.result as SummativeAttemptResult;
      setExamResult(result);

      const missedItems = questions
        .filter((q) => result.missedQuestionIds.includes(q.id))
        .map((q) => ({
          questionId: q.id,
          prompt: flattenBlocksText(q.stim),
          options: q.opts,
          correctIndex: q.a,
          explanation: flattenBlocksText(q.expBlocks),
          topic: q.topic || 'Concept Check',
          diff: q.diff || 'medium',
        }));

      await recordQuizResult({
        bookId,
        bookSlug,
        bookTitle,
        paddedNum,
        chapterSlug,
        chapterTitle,
        accuracyPct: result.accuracyPct,
        xpAwarded: result.totalXpAwarded,
        missedItems,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderNestedBlocks = (nested: NormalizedMicroBlock[]) => (
    <MicroBlockRendererV2 blocks={nested} theme={theme} compact />
  );

  const mins = Math.floor(elapsedSec / 60);
  const secs = String(elapsedSec % 60).padStart(2, '0');
  const activeQuestion = questions[safeActiveIdx];

  return (
    <section
      id="section-2-assessment"
      aria-labelledby="assessment-heading"
      className="mt-14 scroll-mt-28 border-t border-[var(--mr-border)] pt-10 text-start"
    >
      {/* Section Heading + Practice/Exam Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
            Section 2 · Summative Assessment
          </p>
          <h2
            id="assessment-heading"
            className="font-display mt-1 text-[var(--mr-text-xl)] font-semibold leading-[1.28] text-[var(--mr-fg)]"
          >
            Chapter Assessment (<span className="font-mono tabular-nums">{questions.length}</span> Questions)
          </h2>
          <p className="mt-1 text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
            Practice with instant explanations, or run Exam Mode for verified XP.
          </p>
        </div>

        <div
          role="group"
          aria-label="Assessment mode"
          className="inline-flex self-start rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-0.5"
        >
          <button
            type="button"
            onClick={() => handleReset('practice')}
            aria-pressed={mode === 'practice'}
            className={`min-h-8 shrink-0 whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
              mode === 'practice'
                ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
            }`}
          >
            Practice
          </button>
          <button
            type="button"
            onClick={() => handleReset('exam')}
            aria-pressed={mode === 'exam'}
            className={`min-h-8 shrink-0 whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
              mode === 'exam'
                ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
            }`}
          >
            Exam Mode
          </button>
        </div>
      </div>

      {questions.length < 10 && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Author notice: Section 2 currently has {questions.length} MCQs (recommended minimum is 10 MCQs).
          </span>
        </div>
      )}

      {/* Top Interactive Control Card: Progress Bar + Counters + Focus/List Toggle + Quick-Jump Number Strip */}
      <div className="mt-6 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4 sm:p-5">
        {/* Progress Bar */}
        <div className="flex items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
            <span className="font-semibold text-[var(--mr-fg)]">
              Answered {scoreStats.answered}/{scoreStats.total}
            </span>
            {showGradedState && (
              <span className="font-semibold text-[var(--mr-success)]">
                Correct {scoreStats.correct}/{scoreStats.answered}
              </span>
            )}
            {mode === 'exam' && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--mr-fg)]">
                <Clock className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                {mins}:{secs}
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
            {progressPct}%
          </span>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--mr-surface-muted)]">
          <div
            className="h-full rounded-full bg-[var(--mr-accent)] transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Mode Toggle (Focus vs List) + Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--mr-hairline)] pt-3.5">
          <div
            role="group"
            aria-label="Display layout"
            className="inline-flex rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              aria-pressed={viewMode === 'focus'}
              className={`inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                viewMode === 'focus'
                  ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)] border border-[var(--mr-border)]'
                  : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Focus Mode
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-[var(--mr-surface)] text-[var(--mr-accent)] border border-[var(--mr-border)]'
                  : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List Mode
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleReset(mode)}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3 text-xs font-semibold text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        {/* Quick-Jump Number Strip */}
        <div
          role="navigation"
          aria-label="Quick-jump question strip"
          className="mt-3.5 flex flex-wrap gap-1.5"
        >
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const isAnswered = chosen !== undefined;
            const isCorrect = isAnswered && chosen === q.a;
            const isCurrent = viewMode === 'focus' && idx === safeActiveIdx;

            let toneClass =
              'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg-secondary)] hover:border-[var(--mr-accent-border)] hover:text-[var(--mr-fg)]';

            if (isAnswered && showGradedState) {
              toneClass = isCorrect
                ? 'border-[var(--mr-success)]/45 bg-[var(--mr-success-soft)] text-[var(--mr-success)]'
                : 'border-[var(--mr-danger)]/45 bg-[var(--mr-danger-soft)] text-[var(--mr-danger)]';
            } else if (isAnswered) {
              toneClass =
                'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleJumpTo(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ''}`}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 font-mono text-xs font-semibold tabular-nums transition-colors ${toneClass} ${
                  isCurrent ? 'ring-2 ring-[var(--mr-accent)] ring-offset-1 ring-offset-[var(--mr-surface)]' : ''
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Graded Report Banner */}
      {examResult && (
        <div role="status" className="mt-6 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mr-success)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-success)]">
                  Verified Mastery Report
                </p>
                <h3 className="font-display mt-1 text-xl font-semibold tabular-nums text-[var(--mr-fg)]">
                  <span className="font-mono">{examResult.correctCount} / {examResult.totalQuestions}</span> Correct (
                  <span className="font-mono">{examResult.accuracyPct}%</span>)
                </h3>
              </div>
            </div>
            <div className="text-end font-mono tabular-nums">
              <p className="text-lg font-bold text-[var(--mr-accent)]">
                +{examResult.totalXpAwarded} XP
              </p>
              <p className="text-xs text-[var(--mr-muted)]">
                Base {examResult.baseXp}
                {examResult.masteryBonusXp > 0 ? ` + Mastery ${examResult.masteryBonusXp}` : ''}
                {examResult.perfectBonusXp > 0 ? ` + Perfect ${examResult.perfectBonusXp}` : ''} ×{' '}
                {examResult.streakMultiplier}x
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 border-t border-[var(--mr-border)] pt-4 sm:grid-cols-2">
            {examResult.topicBreakdown.map((t) => (
              <div key={t.topic} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[var(--mr-fg)]">{t.topic}</span>
                  <span className="font-mono tabular-nums text-[var(--mr-muted)]">
                    {t.correct}/{t.total} ({t.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--mr-surface-muted)]">
                  <div
                    className="h-full rounded-full bg-[var(--mr-accent)]"
                    style={{ width: `${t.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {examResult.missedQuestionIds.length > 0 && (
            <p className="mt-4 text-xs text-[var(--mr-muted)]">
              <span className="font-mono font-semibold text-[var(--mr-fg)]">
                {examResult.missedQuestionIds.length}
              </span>{' '}
              missed {examResult.missedQuestionIds.length === 1 ? 'item' : 'items'} added to your Mistake Bank.
            </p>
          )}
        </div>
      )}

      {/* Questions: Focus Mode (single item) OR List Mode (all items) */}
      {viewMode === 'focus' && activeQuestion ? (
        <div className="mt-5 space-y-4">
          <McqCard
            key={activeQuestion.id}
            question={activeQuestion}
            index={safeActiveIdx}
            selectedOption={answers[activeQuestion.id]}
            onSelect={(optIdx) => handleSelectOption(activeQuestion.id, optIdx)}
            onRetry={() => handleRetryQuestion(activeQuestion.id)}
            theme={theme}
            renderBlocks={renderNestedBlocks}
            deferFeedback={mode === 'exam' && !examResult}
            locked={Boolean(examResult)}
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeActiveIdx === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-3.5 text-xs font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              Previous
            </button>

            <span className="font-mono text-xs font-medium tabular-nums text-[var(--mr-muted)]">
              {safeActiveIdx + 1} / {questions.length}
            </span>

            <button
              type="button"
              disabled={safeActiveIdx >= questions.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-3.5 text-xs font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-4 sm:space-y-5">
          {questions.map((q, qIdx) => (
            <McqCard
              key={q.id}
              question={q}
              index={qIdx}
              selectedOption={answers[q.id]}
              onSelect={(optIdx) => handleSelectOption(q.id, optIdx)}
              onRetry={() => handleRetryQuestion(q.id)}
              theme={theme}
              renderBlocks={renderNestedBlocks}
              deferFeedback={mode === 'exam' && !examResult}
              locked={Boolean(examResult)}
            />
          ))}
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="mt-4 text-sm font-medium text-[var(--mr-danger)]">
          {errorMsg}
        </p>
      )}

      {!examResult && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mr-border)] pt-6">
          <p className="text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
            {mode === 'exam'
              ? 'Submit your answers for verified XP and topic mastery grading.'
              : 'Record your score and log any missed items to your Mistake Bank.'}
          </p>
          <button
            type="button"
            disabled={submitting || scoreStats.answered === 0}
            onClick={handleSubmitExam}
            className="inline-flex min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[var(--mr-accent)] px-5 text-sm font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Grading...' : 'Submit & Award XP'}
          </button>
        </div>
      )}
    </section>
  );
}

export type { SummativeQuestion };
