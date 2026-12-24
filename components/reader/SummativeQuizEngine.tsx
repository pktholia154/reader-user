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
  const [viewMode, setViewMode] = useState<'focus' | 'list'>('list');
  const [activeIndex, setActiveIndex] = useState(0);
  const [multiStatus, setMultiStatus] = useState<
    Record<string, { answered: boolean; correct: boolean }>
  >({});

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

  const getQuestionState = (q: NormalizedMcq): { answered: boolean; correct: boolean } => {
    const isMulti = q.questionType === 'multi' || (q.ansIndices && q.ansIndices.length > 1);
    if (isMulti) {
      return multiStatus[q.id] ?? { answered: false, correct: false };
    }
    const chosen = answers[q.id];
    if (chosen === undefined) return { answered: false, correct: false };
    return { answered: true, correct: chosen === q.a };
  };

  const scoreStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of questions) {
      const isMulti = q.questionType === 'multi' || (q.ansIndices && q.ansIndices.length > 1);
      if (isMulti) {
        const st = multiStatus[q.id];
        if (st?.answered) {
          answered++;
          if (st.correct) correct++;
        }
        continue;
      }
      const chosen = answers[q.id];
      if (chosen !== undefined) {
        answered++;
        if (chosen === q.a) correct++;
      }
    }
    return { answered, correct, total: questions.length };
  }, [answers, multiStatus, questions]);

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

  const handleMultiStatusChange = (qId: string, status: { answered: boolean; correct: boolean }) => {
    setMultiStatus((prev) => ({ ...prev, [qId]: status }));
  };

  const handleReset = (nextMode: 'practice' | 'exam') => {
    setMode(nextMode);
    if (nextMode === 'practice') {
      resetPracticeAnswers();
    } else {
      setExamAnswers({});
    }
    setMultiStatus({});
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
      className="mt-1 scroll-mt-[142px] text-start sm:mt-2"
    >
      {/* Section Heading + Practice/Exam Switcher */}
      <div className="flex flex-col gap-2.5 px-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:px-0">
        <div>
          <h2
            id="assessment-heading"
            className="font-display text-[var(--mr-text-xl)] font-semibold leading-[1.28] text-[var(--mr-fg)]"
          >
            Chapter Assessment (<span className="font-mono tabular-nums">{questions.length}</span> Questions)
          </h2>
          <p className="mt-0.5 text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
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
            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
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
            className={`min-h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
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
        <div className="mt-3 rounded-none border-x-0 border-y border-amber-300/80 bg-amber-500/[0.06] px-3 py-2 text-xs leading-[1.42] text-amber-800 sm:rounded-xl sm:border sm:px-4 sm:py-2.5 dark:border-amber-500/30 dark:bg-amber-400/[0.08] dark:text-amber-300">
          <AlertTriangle className="me-1.5 inline-block h-4 w-4 align-[-3px]" aria-hidden="true" />
          Author notice: Section 2 currently has {questions.length} MCQs (recommended minimum is 10 MCQs).
        </div>
      )}

      {/* Sticky Question Palette Bar: Progress + List/Focus Switch + Reset + All Question Jump Tiles */}
      <div className="sticky top-[146px] z-10 mt-3 border-y border-[var(--mr-border)] bg-[var(--mr-bg)]/95 px-3 py-2.5 backdrop-blur-md sm:mt-4 sm:rounded-xl sm:border sm:px-4 sm:py-3 md:top-[152px]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
            <span className="font-semibold text-[var(--mr-fg)]">
              {scoreStats.answered}/{scoreStats.total} answered
            </span>
            {showGradedState && scoreStats.answered > 0 && (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {scoreStats.correct} right
              </span>
            )}
            {mode === 'exam' && (
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--mr-fg)]">
                <Clock className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                {mins}:{secs}
              </span>
            )}
            <span className="text-[11px] font-semibold text-[var(--mr-accent)]">{progressPct}%</span>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Display layout"
              className="inline-flex rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'border border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-accent)]'
                    : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                <List className="h-3 w-3" aria-hidden="true" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('focus')}
                aria-pressed={viewMode === 'focus'}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold transition-colors ${
                  viewMode === 'focus'
                    ? 'border border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-accent)]'
                    : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                Focus
              </button>
            </div>

            {scoreStats.answered > 0 && (
              <button
                type="button"
                onClick={() => handleReset(mode)}
                title="Reset answers"
                aria-label="Reset answers"
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-2 text-[11px] font-semibold text-[var(--mr-muted)] transition-colors hover:text-[var(--mr-fg)]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--mr-surface-muted)]">
          <div
            className="h-full rounded-full bg-[var(--mr-accent)] transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Always-Visible Question Palette */}
        <div
          role="navigation"
          aria-label="Question palette"
          className="mt-2 flex flex-wrap gap-1.5"
        >
          {questions.map((q, idx) => {
            const st = getQuestionState(q);
            const isCurrent = idx === safeActiveIdx;

            let toneClass =
              'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-muted)] hover:border-[var(--mr-accent-border)] hover:text-[var(--mr-fg)]';

            if (st.answered && showGradedState) {
              toneClass = st.correct
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300';
            } else if (st.answered) {
              toneClass =
                'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleJumpTo(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Question ${idx + 1}${
                  st.answered
                    ? showGradedState
                      ? st.correct
                        ? ', correct'
                        : ', incorrect'
                      : ', attempted'
                    : ', not attempted'
                }`}
                className={`inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${toneClass} ${
                  isCurrent && viewMode === 'focus'
                    ? 'ring-2 ring-[var(--mr-accent)] ring-offset-1 ring-offset-[var(--mr-bg)]'
                    : ''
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
        <div role="status" className="mt-4 rounded-none border-x-0 border-y border-emerald-500/30 bg-emerald-500/[0.06] p-3.5 sm:mt-5 sm:rounded-xl sm:border sm:p-6 dark:border-emerald-400/30 dark:bg-emerald-400/[0.08]">
          <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <ShieldCheck
                  className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                  aria-hidden="true"
                />
                Verified Mastery Report
              </p>
              <h3 className="font-display mt-1 text-xl font-semibold tabular-nums text-[var(--mr-fg)]">
                <span className="font-mono">{examResult.correctCount} / {examResult.totalQuestions}</span> Correct (
                <span className="font-mono">{examResult.accuracyPct}%</span>)
              </h3>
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

      {/* Questions: List Mode (default, toggle/collapsible) OR Focus Mode (single expanded item) */}
      {viewMode === 'focus' && activeQuestion ? (
        <div className="mt-4 space-y-4">
          <McqCard
            key={activeQuestion.id}
            question={activeQuestion}
            index={safeActiveIdx}
            selectedOption={answers[activeQuestion.id]}
            onSelect={(optIdx) => handleSelectOption(activeQuestion.id, optIdx)}
            onRetry={() => handleRetryQuestion(activeQuestion.id)}
            onMultiStatusChange={(st) => handleMultiStatusChange(activeQuestion.id, st)}
            theme={theme}
            renderBlocks={renderNestedBlocks}
            deferFeedback={mode === 'exam' && !examResult}
            locked={Boolean(examResult)}
          />

          <div className="flex items-center justify-between gap-3 px-3 sm:px-0">
            <button
              type="button"
              disabled={safeActiveIdx === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-3.5 text-xs font-semibold text-[var(--mr-fg)] transition-colors hover:border-[var(--mr-accent)] disabled:opacity-40"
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
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-3.5 text-xs font-semibold text-[var(--mr-fg)] transition-colors hover:border-[var(--mr-accent)] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 sm:space-y-3">
          {questions.map((q, qIdx) => (
            <McqCard
              key={q.id}
              question={q}
              index={qIdx}
              selectedOption={answers[q.id]}
              onSelect={(optIdx) => handleSelectOption(q.id, optIdx)}
              onRetry={() => handleRetryQuestion(q.id)}
              onMultiStatusChange={(st) => handleMultiStatusChange(q.id, st)}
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
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mr-border)] px-3 pt-5 sm:mt-6 sm:gap-4 sm:px-0 sm:pt-6">
          <p className="text-[var(--mr-text-sm)] text-[var(--mr-muted)]">
            {mode === 'exam'
              ? 'Submit your answers for verified XP and topic mastery grading.'
              : 'Record your score and log any missed items to your Mistake Bank.'}
          </p>
          <button
            type="button"
            disabled={submitting || scoreStats.answered === 0}
            onClick={handleSubmitExam}
            className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[var(--mr-accent)] px-5 text-sm font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Grading...' : 'Submit & Award XP'}
          </button>
        </div>
      )}
    </section>
  );
}

export type { SummativeQuestion };
