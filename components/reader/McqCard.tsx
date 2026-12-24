'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Square,
  XCircle,
} from 'lucide-react';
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
  /** When true (used for inline Quick Checks and list-mode assessment cards), starts collapsed behind a minimal toggle button. */
  collapsible?: boolean;
  /** Optional callback so parent palettes/counters track multi-correct MCQ attempted & correct state. */
  onMultiStatusChange?: (status: { answered: boolean; correct: boolean }) => void;
}

function getDiffStyle(diff: string, theme: ReaderTheme): { border: string; color: string } {
  if (diff === 'easy') {
    return theme === 'dark'
      ? { border: 'rgba(110, 231, 183, 0.35)', color: '#6EE7B7' }
      : { border: '#A7F3D0', color: '#065F46' };
  }
  if (diff === 'hard') {
    return theme === 'dark'
      ? { border: 'rgba(253, 164, 175, 0.35)', color: '#FDA4AF' }
      : { border: '#FECDD3', color: '#9F1239' };
  }
  return theme === 'dark'
    ? { border: 'rgba(252, 211, 77, 0.35)', color: '#FCD34D' }
    : { border: '#FDE68A', color: '#92400E' };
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
  collapsible = false,
  onMultiStatusChange,
}: McqCardProps) {
  const [hintOpen, setHintOpen] = useState(false);
  const [expanded, setExpanded] = useState(!collapsible);
  const [multiSelected, setMultiSelected] = useState<number[]>([]);
  const [multiSubmitted, setMultiSubmitted] = useState(false);

  const ansIndices = useMemo(() => {
    if (question.ansIndices && question.ansIndices.length > 0) {
      return [...question.ansIndices].sort((a, b) => a - b);
    }
    return [question.a];
  }, [question.ansIndices, question.a]);

  const isMulti = question.questionType === 'multi' || ansIndices.length > 1;
  const optIds = useMemo(
    () => question.opts.map((_, i) => question.optIds?.[i] || String.fromCharCode(65 + i)),
    [question.opts, question.optIds]
  );

  const answered = isMulti ? multiSubmitted : selectedOption !== undefined;
  const showFeedback = (answered && !deferFeedback) || locked;
  const isCorrect = useMemo(() => {
    if (!answered) return false;
    if (isMulti) {
      const sortedSel = [...multiSelected].sort((a, b) => a - b);
      return (
        sortedSel.length === ansIndices.length &&
        sortedSel.every((v, i) => v === ansIndices[i])
      );
    }
    return selectedOption === question.a;
  }, [answered, isMulti, multiSelected, ansIndices, selectedOption, question.a]);

  const isDisabled = locked || (answered && !deferFeedback);

  const palette = useMemo(() => {
    const bodyInk =
      theme === 'dark' ? '#F8FAFC' : theme === 'sepia' ? '#261F16' : '#0F172A';
    if (theme === 'dark') {
      return {
        bodyInk,
        rightBg: 'rgba(16, 185, 129, 0.1)',
        rightBorder: 'rgba(52, 211, 153, 0.45)',
        rightText: '#34D399',
        wrongBg: 'rgba(244, 63, 94, 0.1)',
        wrongBorder: 'rgba(251, 113, 133, 0.45)',
        wrongText: '#FB7185',
        amberBg: 'rgba(251, 191, 36, 0.08)',
        amberBorder: 'rgba(251, 191, 36, 0.4)',
        amberText: '#FBBF24',
        selectedBg: 'rgba(129, 140, 248, 0.12)',
        selectedBorder: 'rgba(129, 140, 248, 0.5)',
        selectedText: '#818CF8',
        cardBg: 'rgba(129, 140, 248, 0.07)',
      };
    }
    if (theme === 'sepia') {
      return {
        bodyInk,
        rightBg: 'rgba(5, 150, 105, 0.07)',
        rightBorder: 'rgba(5, 150, 105, 0.45)',
        rightText: '#047857',
        wrongBg: 'rgba(225, 29, 72, 0.06)',
        wrongBorder: 'rgba(225, 29, 72, 0.45)',
        wrongText: '#BE123C',
        amberBg: 'rgba(180, 83, 9, 0.065)',
        amberBorder: 'rgba(180, 83, 9, 0.4)',
        amberText: '#B45309',
        selectedBg: 'rgba(67, 56, 202, 0.07)',
        selectedBorder: 'rgba(67, 56, 202, 0.45)',
        selectedText: '#4338CA',
        cardBg: 'rgba(67, 56, 202, 0.045)',
      };
    }
    return {
      bodyInk,
      rightBg: 'rgba(16, 185, 129, 0.065)',
      rightBorder: 'rgba(16, 185, 129, 0.45)',
      rightText: '#047857',
      wrongBg: 'rgba(244, 63, 94, 0.055)',
      wrongBorder: 'rgba(244, 63, 94, 0.45)',
      wrongText: '#BE123C',
      amberBg: 'rgba(245, 158, 11, 0.065)',
      amberBorder: 'rgba(245, 158, 11, 0.45)',
      amberText: '#B45309',
      selectedBg: 'rgba(67, 56, 202, 0.06)',
      selectedBorder: 'rgba(67, 56, 202, 0.45)',
      selectedText: '#4338CA',
      cardBg: 'rgba(67, 56, 202, 0.038)',
    };
  }, [theme]);

  const diffStyle = question.diff ? getDiffStyle(question.diff, theme) : null;
  const displayLabel = sectionLabel || `Q${String(index + 1).padStart(2, '0')}`;
  const correctLabels = ansIndices.map((idx) => optIds[idx] ?? String.fromCharCode(65 + idx)).join(', ');

  const handleOptionClick = (optIdx: number) => {
    if (isDisabled) return;
    if (isMulti) {
      setMultiSelected((prev) =>
        prev.includes(optIdx) ? prev.filter((x) => x !== optIdx) : [...prev, optIdx]
      );
      return;
    }
    onSelect(optIdx);
  };

  const handleMultiSubmit = () => {
    if (multiSelected.length === 0) return;
    setMultiSubmitted(true);
    const sortedSel = [...multiSelected].sort((a, b) => a - b);
    const right =
      sortedSel.length === ansIndices.length &&
      sortedSel.every((v, i) => v === ansIndices[i]);
    onMultiStatusChange?.({ answered: true, correct: right });
  };

  const handleRetryClick = () => {
    setHintOpen(false);
    if (isMulti) {
      setMultiSelected([]);
      setMultiSubmitted(false);
      onMultiStatusChange?.({ answered: false, correct: false });
    } else {
      onRetry();
    }
  };

  if (collapsible && !expanded) {
    const showLabelPrefix = Boolean(sectionLabel) || !question.topic;
    return (
      <article
        id={question.id}
        style={{ backgroundColor: palette.cardBg }}
        className="scroll-mt-[236px] rounded-none border-x-0 border-y border-[var(--mr-accent-border)] transition-colors hover:border-[var(--mr-accent)] sm:scroll-mt-[224px] sm:rounded-xl sm:border"
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded={false}
          className="block w-full cursor-pointer px-3 py-3 text-start text-[0.94em] leading-[1.44] sm:px-5 sm:py-3.5 sm:leading-[1.5]"
        >
          <HelpCircle
            className="me-1.5 inline-block h-4 w-4 align-[-3px] text-[var(--mr-accent)]"
            aria-hidden="true"
          />
          {showLabelPrefix && (
            <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-[var(--mr-accent)]">
              {displayLabel}
            </span>
          )}
          {question.topic && (
            <>
              {showLabelPrefix && (
                <span className="mx-1.5 text-xs text-[var(--mr-muted)]" aria-hidden="true">·</span>
              )}
              <span className="font-semibold text-[var(--mr-fg)]">
                <RichTextMath text={question.topic} />
              </span>
            </>
          )}
          {isMulti && (
            <span className="ms-1.5 inline-block whitespace-nowrap rounded-md border border-[var(--mr-accent-border)] bg-[var(--mr-bg)] px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold leading-none text-[var(--mr-accent)]">
              Multi
            </span>
          )}
          {question.diff && diffStyle && (
            <span
              className="ms-1.5 inline-block whitespace-nowrap rounded-md border px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold capitalize leading-none"
              style={{ borderColor: diffStyle.border, color: diffStyle.color, backgroundColor: 'var(--mr-bg)' }}
            >
              {question.diff}
            </span>
          )}
          {answered && (
            <span
              className="ms-1.5 inline-flex items-center gap-0.5 whitespace-nowrap align-middle font-mono text-[11px] font-semibold"
              style={{ color: isCorrect ? palette.rightText : palette.amberText }}
            >
              {isCorrect ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isCorrect ? 'Correct' : 'Wrong'}
            </span>
          )}
          <span className="ms-2 inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-[var(--mr-accent)] px-2 py-0.5 align-middle font-mono text-[11px] font-semibold leading-snug text-[var(--mr-accent-fg)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {answered ? 'Review' : 'Try'}
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          </span>
        </button>
      </article>
    );
  }

  return (
    <article
      id={question.id}
      style={{ backgroundColor: palette.cardBg }}
      className="scroll-mt-[236px] rounded-none border-x-0 border-y border-[var(--mr-accent-border)] px-3 py-3 sm:scroll-mt-[224px] sm:rounded-xl sm:border sm:px-5 sm:py-4"
    >
      <div className="mb-2.5 text-xs leading-[1.46]">
        <HelpCircle
          className="me-1.5 inline-block h-4 w-4 align-[-3px] text-[var(--mr-accent)]"
          aria-hidden="true"
        />
        <span className="whitespace-nowrap font-mono font-semibold tabular-nums text-[var(--mr-accent)]">
          {displayLabel}
        </span>
        {question.topic && (
          <>
            <span className="mx-1.5 text-[var(--mr-muted)]" aria-hidden="true">·</span>
            <span className="font-semibold text-[var(--mr-fg)]">
              <RichTextMath text={question.topic} />
            </span>
          </>
        )}
        {isMulti && (
          <span className="ms-1.5 inline-block whitespace-nowrap rounded-md border border-[var(--mr-accent-border)] bg-[var(--mr-bg)] px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold leading-none text-[var(--mr-accent)]">
            Select all that apply
          </span>
        )}
        {question.diff && diffStyle && (
          <span
            className="ms-1.5 inline-block whitespace-nowrap rounded-md border px-1.5 py-0.5 align-middle font-mono text-[10px] font-semibold capitalize leading-none"
            style={{ borderColor: diffStyle.border, color: diffStyle.color, backgroundColor: 'var(--mr-bg)' }}
          >
            {question.diff}
          </span>
        )}
        {question.hint && !showFeedback && (
          <button
            type="button"
            onClick={() => setHintOpen((v) => !v)}
            aria-expanded={hintOpen}
            className="ms-2 inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2 py-0.5 align-middle text-[11px] font-medium text-[var(--mr-muted)] transition-colors hover:border-[var(--mr-accent)] hover:text-[var(--mr-fg)]"
          >
            <Lightbulb className="h-3 w-3 text-[var(--mr-warn)]" aria-hidden="true" />
            {hintOpen ? 'Hide Hint' : 'Hint'}
          </button>
        )}
        {showFeedback && !locked && (
          <button
            type="button"
            onClick={handleRetryClick}
            className="ms-2 inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2 py-0.5 align-middle text-[11px] font-medium text-[var(--mr-muted)] transition-colors hover:border-[var(--mr-accent)] hover:text-[var(--mr-fg)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        )}
        {collapsible && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-expanded={true}
            aria-label="Collapse quick check"
            className="ms-1.5 inline-flex cursor-pointer items-center gap-0.5 whitespace-nowrap rounded-md border border-[var(--mr-border)] bg-[var(--mr-bg)] px-1.5 py-0.5 align-middle text-[11px] font-medium text-[var(--mr-muted)] transition-colors hover:border-[var(--mr-accent)] hover:text-[var(--mr-fg)]"
          >
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Hide</span>
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        <motion.div
          key="mcq-body"
          initial={collapsible ? { opacity: 0, height: 0 } : false}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="space-y-2 leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.55]">
            {renderBlocks(question.stim)}
          </div>

          {question.hint && hintOpen && !showFeedback && (
            <div
              style={{
                backgroundColor: palette.amberBg,
                borderColor: palette.amberBorder,
                color: palette.bodyInk,
              }}
              className="mt-2.5 rounded-lg border px-3 py-2 text-[0.9em] leading-[1.44] sm:px-3.5 sm:py-2.5 sm:leading-[1.52]"
            >
              <Lightbulb
                className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px]"
                style={{ color: palette.amberText }}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold" style={{ color: palette.amberText }}>
                Hint:{' '}
              </span>
              <RichTextMath text={question.hint} />
            </div>
          )}

          <div
            role={isMulti ? 'group' : 'radiogroup'}
            aria-label={`Options for ${displayLabel}`}
            className="mt-3 grid gap-2"
          >
            {question.opts.map((opt, optIdx) => {
              const letter = optIds[optIdx] || String.fromCharCode(65 + optIdx);
              const optWhy = question.optWhys?.[optIdx];
              const isChosen = isMulti
                ? multiSelected.includes(optIdx)
                : selectedOption === optIdx;
              const isRightOpt = showFeedback && ansIndices.includes(optIdx);
              const isWrongChosen = showFeedback && isChosen && !ansIndices.includes(optIdx);
              const isPendingChosen = (isMulti && !showFeedback && isChosen) || (deferFeedback && !showFeedback && isChosen);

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
              } else if (isPendingChosen) {
                bg = palette.selectedBg;
                border = palette.selectedBorder;
                badgeColor = palette.selectedText;
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  role={isMulti ? 'checkbox' : 'radio'}
                  aria-checked={isChosen}
                  disabled={isDisabled}
                  onClick={() => handleOptionClick(optIdx)}
                  style={{
                    backgroundColor: bg,
                    borderColor: border,
                    color: palette.bodyInk,
                  }}
                  className={`flex min-h-10 w-full items-start justify-between gap-2 rounded-lg border px-3 py-2 text-start text-[0.94em] leading-[1.38] transition-colors sm:px-3.5 sm:py-2.5 sm:leading-[1.46] ${
                    isDisabled
                      ? 'cursor-default'
                      : 'cursor-pointer hover:border-[var(--mr-accent)]'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    {isMulti && (
                      isChosen ? (
                        <CheckSquare
                          className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                          style={{ color: isRightOpt ? palette.rightText : isWrongChosen ? palette.wrongText : 'var(--mr-accent)' }}
                          aria-hidden="true"
                        />
                      ) : (
                        <Square
                          className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                          style={{ color: isRightOpt ? palette.rightText : 'var(--mr-muted)' }}
                          aria-hidden="true"
                        />
                      )
                    )}
                    <span
                      className="me-1.5 font-mono text-xs font-semibold tabular-nums"
                      style={{ color: badgeColor }}
                    >
                      {letter}.
                    </span>
                    <RichTextMath text={opt} />
                    {showFeedback && optWhy && (
                      <span
                        className="mt-1 block text-xs leading-[1.38]"
                        style={{
                          color: isRightOpt
                            ? palette.rightText
                            : isWrongChosen
                              ? palette.wrongText
                              : 'var(--mr-muted)',
                        }}
                      >
                        <RichTextMath text={optWhy} />
                      </span>
                    )}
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

          {isMulti && !showFeedback && !locked && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={multiSelected.length === 0}
                onClick={handleMultiSubmit}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--mr-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--mr-accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Check Answer{multiSelected.length > 0 ? ` (${multiSelected.length})` : ''}
              </button>
              {multiSelected.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMultiSelected([])}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--mr-muted)] hover:text-[var(--mr-fg)]"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {showFeedback && (
            <div
              role="status"
              style={{
                backgroundColor: isCorrect ? palette.rightBg : palette.amberBg,
                borderColor: isCorrect ? palette.rightBorder : palette.amberBorder,
                color: palette.bodyInk,
              }}
              className="mt-3 rounded-lg border px-3 py-2.5 text-[0.92em] leading-[1.44] sm:px-4 sm:py-3 sm:leading-[1.54]"
            >
              <p
                className="mb-1 text-xs font-semibold leading-[1.35]"
                style={{ color: isCorrect ? palette.rightText : palette.amberText }}
              >
                {isCorrect ? (
                  <CheckCircle2
                    className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                    style={{ color: palette.rightText }}
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                    style={{ color: palette.amberText }}
                    aria-hidden="true"
                  />
                )}
                {isCorrect
                  ? `Correct — ${isMulti ? 'Answers' : 'Answer'} ${correctLabels}`
                  : answered
                    ? `Not quite — Correct ${isMulti ? 'answers are' : 'answer is'} ${correctLabels}`
                    : `Unanswered — Correct ${isMulti ? 'answers are' : 'answer is'} ${correctLabels}`}
              </p>
              {question.expBlocks.length > 0 ? (
                <div className="space-y-2 leading-[1.44] sm:leading-[1.54]">
                  {renderBlocks(question.expBlocks)}
                </div>
              ) : (
                <p className="text-xs text-[var(--mr-muted)]">
                  No detailed explanation provided for this question.
                </p>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </article>
  );
}
