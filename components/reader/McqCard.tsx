'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Lightbulb, RotateCcw, XCircle } from 'lucide-react';
import type { NormalizedMcq, NormalizedMicroBlock } from '@/lib/reader/normalizeChapter';
import type { ReaderTheme } from '@/lib/reader/themeAndSvg';
import { RichTextMath } from './RichTextMath';

export interface McqCardProps {
  question: NormalizedMcq;
  index: number;
  selectedOption: number | undefined;
  onSelect: (optionIndex: number) => void;
  onRetry: () => void;
  theme: ReaderTheme;
  renderBlocks: (blocks: NormalizedMicroBlock[]) => React.ReactNode;
  sectionLabel?: string;
  deferFeedback?: boolean;
  locked?: boolean;
}

function getDiffStyle(diff: string, theme: ReaderTheme): { bg: string; color: string } {
  if (diff === 'easy') {
    return theme === 'dark'
      ? { bg: '#0F2622', color: '#6EE7B7' }
      : { bg: '#ECFDF5', color: '#065F46' };
  }
  if (diff === 'hard') {
    return theme === 'dark'
      ? { bg: '#2B1419', color: '#FDA4AF' }
      : { bg: '#FFF1F2', color: '#9F1239' };
  }
  return theme === 'dark'
    ? { bg: '#2A2110', color: '#FCD34D' }
    : { bg: '#FFFBEB', color: '#92400E' };
}

export function McqCard({
  question,
  index,
  selectedOption,
  onSelect,
  onRetry,
  theme,
  renderBlocks,
  sectionLabel,
  deferFeedback = false,
  locked = false,
}: McqCardProps) {
  const [hintOpen, setHintOpen] = useState(false);

  const answered = selectedOption !== undefined;
  const showFeedback = (answered && !deferFeedback) || locked;
  const isCorrect = answered && selectedOption === question.a;
  const isDisabled = locked || (answered && !deferFeedback);

  const palette = useMemo(() => {
    const bodyInk =
      theme === 'dark' ? '#F8FAFC' : theme === 'sepia' ? '#2C2418' : '#0F172A';
    if (theme === 'dark') {
      return {
        bodyInk,
        rightBg: '#06261E',
        rightBorder: '#065F46',
        rightText: '#34D399',
        wrongBg: '#2B1119',
        wrongBorder: '#881337',
        wrongText: '#FB7185',
        amberBg: '#2A1D08',
        amberBorder: '#78350F',
        amberText: '#FBBF24',
        selectedBg: '#171C3A',
        selectedBorder: '#818CF8',
        selectedText: '#818CF8',
      };
    }
    if (theme === 'sepia') {
      return {
        bodyInk,
        rightBg: '#EDF4EA',
        rightBorder: '#BBD4B6',
        rightText: '#059669',
        wrongBg: '#F9EBE6',
        wrongBorder: '#E6BDB5',
        wrongText: '#E11D48',
        amberBg: '#F8F0E0',
        amberBorder: '#DFC79C',
        amberText: '#D97706',
        selectedBg: '#EFE9FB',
        selectedBorder: '#4338CA',
        selectedText: '#4338CA',
      };
    }
    return {
      bodyInk,
      rightBg: '#ECFDF5',
      rightBorder: '#A7F3D0',
      rightText: '#059669',
      wrongBg: '#FFF1F2',
      wrongBorder: '#FECDD3',
      wrongText: '#E11D48',
      amberBg: '#FFFBEB',
      amberBorder: '#FDE68A',
      amberText: '#D97706',
      selectedBg: '#EEF2FF',
      selectedBorder: '#4338CA',
      selectedText: '#4338CA',
    };
  }, [theme]);

  const diffStyle = question.diff ? getDiffStyle(question.diff, theme) : null;

  return (
    <article
      id={question.id}
      className="scroll-mt-28 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4 sm:px-6 sm:py-5"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <HelpCircle
            className="mt-[2px] h-4 w-4 shrink-0 text-[var(--mr-accent)]"
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span className="font-mono font-semibold tabular-nums text-[var(--mr-accent)]">
              {sectionLabel || `Q${String(index + 1).padStart(2, '0')}`}
            </span>
            {question.topic && (
              <>
                <span className="text-[var(--mr-muted)]" aria-hidden="true">·</span>
                <span className="font-semibold text-[var(--mr-fg)]">
                  <RichTextMath text={question.topic} />
                </span>
              </>
            )}
            {question.diff && diffStyle && (
              <span
                className="rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold capitalize"
                style={{ backgroundColor: diffStyle.bg, color: diffStyle.color }}
              >
                {question.diff}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {question.hint && !showFeedback && (
            <button
              type="button"
              onClick={() => setHintOpen((v) => !v)}
              aria-expanded={hintOpen}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2.5 py-1 text-xs font-medium text-[var(--mr-muted)] transition-colors hover:border-[var(--mr-accent)] hover:text-[var(--mr-fg)]"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[var(--mr-warn)]" aria-hidden="true" />
              {hintOpen ? 'Hide Hint' : 'Hint'}
            </button>
          )}
          {showFeedback && !locked && (
            <button
              type="button"
              onClick={() => {
                setHintOpen(false);
                onRetry();
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-2)] hover:text-[var(--mr-fg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 text-[var(--mr-fg)]">
        {renderBlocks(question.stim)}
      </div>

      {question.hint && hintOpen && !showFeedback && (
        <div
          style={{
            backgroundColor: palette.amberBg,
            borderColor: palette.amberBorder,
            color: palette.bodyInk,
          }}
          className="mt-3 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[0.9em] leading-relaxed"
        >
          <Lightbulb
            className="mt-[3px] h-4 w-4 shrink-0"
            style={{ color: palette.amberText }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold" style={{ color: palette.amberText }}>
              Hint
            </p>
            <div className="mt-0.5">
              <RichTextMath text={question.hint} />
            </div>
          </div>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label={`Options for ${sectionLabel || `Question ${index + 1}`}`}
        className="mt-4 grid gap-2.5"
      >
        {question.opts.map((opt, optIdx) => {
          const letter = String.fromCharCode(65 + optIdx);
          const isChosen = selectedOption === optIdx;
          const isRightOpt = showFeedback && optIdx === question.a;
          const isWrongChosen = showFeedback && isChosen && optIdx !== question.a;
          const isDeferredChosen = deferFeedback && !showFeedback && isChosen;

          let bg = 'var(--mr-bg)';
          let border = 'var(--mr-border)';
          let badgeColor = 'var(--mr-muted)';

          if (isRightOpt) {
            bg = palette.rightBg;
            border = palette.rightBorder;
            badgeColor = palette.rightText;
          } else if (isWrongChosen) {
            bg = palette.wrongBg;
            border = palette.wrongBorder;
            badgeColor = palette.wrongText;
          } else if (isDeferredChosen) {
            bg = palette.selectedBg;
            border = palette.selectedBorder;
            badgeColor = palette.selectedText;
          }

          return (
            <button
              key={optIdx}
              type="button"
              role="radio"
              aria-checked={isChosen}
              disabled={isDisabled}
              onClick={() => onSelect(optIdx)}
              style={{
                backgroundColor: bg,
                borderColor: border,
                color: palette.bodyInk,
              }}
              className={`flex min-h-11 w-full items-start justify-between gap-3 rounded-lg border px-4 py-2.5 text-start text-[0.94em] leading-snug transition-colors ${
                isDisabled
                  ? 'cursor-default'
                  : 'cursor-pointer hover:border-[var(--mr-accent)]'
              }`}
            >
              <span className="flex min-w-0 items-start gap-2.5">
                <span
                  className="mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums"
                  style={{ color: badgeColor }}
                >
                  {letter}.
                </span>
                <span className="min-w-0">
                  <RichTextMath text={opt} />
                </span>
              </span>

              {isRightOpt && (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: palette.rightText }}
                  aria-label="Correct option"
                />
              )}
              {isWrongChosen && (
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: palette.wrongText }}
                  aria-label="Incorrect selection"
                />
              )}
            </button>
          );
        })}
      </div>

      {showFeedback && (
        <div
          role="status"
          style={{
            backgroundColor: isCorrect ? palette.rightBg : palette.amberBg,
            borderColor: isCorrect ? palette.rightBorder : palette.amberBorder,
            color: palette.bodyInk,
          }}
          className="mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-[0.92em]"
        >
          {isCorrect ? (
            <CheckCircle2
              className="mt-[2px] h-4 w-4 shrink-0"
              style={{ color: palette.rightText }}
              aria-hidden="true"
            />
          ) : (
            <XCircle
              className="mt-[2px] h-4 w-4 shrink-0"
              style={{ color: palette.amberText }}
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1">
            <p
              className="mb-1.5 text-xs font-semibold"
              style={{ color: isCorrect ? palette.rightText : palette.amberText }}
            >
              {isCorrect
                ? `Correct — Answer ${String.fromCharCode(65 + question.a)}`
                : answered
                  ? `Not quite — Correct answer is ${String.fromCharCode(65 + question.a)}`
                  : `Unanswered — Correct answer is ${String.fromCharCode(65 + question.a)}`}
            </p>
            {question.expBlocks.length > 0 ? (
              <div className="space-y-2.5 leading-relaxed">
                {renderBlocks(question.expBlocks)}
              </div>
            ) : (
              <p className="text-xs text-[var(--mr-muted)]">
                No detailed explanation provided for this question.
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
