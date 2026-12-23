'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookMarked,
  Box,
  Calculator,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Clock,
  Columns2,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  GitCompare,
  GitFork,
  Info,
  Layers,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  ListOrdered,
  MessageSquare,
  Quote,
  RotateCcw,
  Shapes,
  ShieldAlert,
  Sigma,
  SlidersHorizontal,
  Table2,
  Terminal,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import type { NormalizedMicroBlock } from '@/lib/reader/normalizeChapter';
import {
  getSemanticPalette,
  getSemanticTone,
  headingAnchorId,
  type ReaderTheme,
} from '@/lib/reader/themeAndSvg';
import { DisplayFormula, RichTextMath } from './RichTextMath';
import {
  ChartVisualBlock,
  GeoVisualBlock,
  Html5WidgetBlock,
  NotationVisualBlock,
  PlotVisualBlock,
  SvgVisualBlock,
} from './VisualBlocks';
import { McqCard } from './McqCard';

type IconComponent = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

const CALLOUT_DEFAULTS: Record<string, { label: string; Icon: IconComponent }> = {
  exam_trap: { label: 'Exam Trap', Icon: AlertTriangle },
  alert: { label: 'Alert', Icon: AlertTriangle },
  warn: { label: 'Warning', Icon: ShieldAlert },
  warning: { label: 'Warning', Icon: ShieldAlert },
  example: { label: 'Worked Example', Icon: Calculator },
  case_study: { label: 'Case Study', Icon: Calculator },
  tip: { label: 'Study Tip', Icon: Lightbulb },
  def: { label: 'Definition', Icon: BookMarked },
  definition: { label: 'Definition', Icon: BookMarked },
  theorem: { label: 'Theorem', Icon: BookMarked },
  activity: { label: 'Guided Activity', Icon: FlaskConical },
  info: { label: 'Info', Icon: Info },
  note: { label: 'Note', Icon: Info },
  callout: { label: 'Key Concept', Icon: Info },
};

function Caption({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <figcaption className="mt-2 text-xs leading-relaxed text-[var(--mr-muted)]">
      <RichTextMath text={text} />
    </figcaption>
  );
}

function BlockTopHeader({
  Icon,
  title,
  iconColor,
  titleColor,
  rightSlot,
  className = 'mb-2.5',
}: {
  Icon: IconComponent;
  title?: string;
  iconColor?: string;
  titleColor?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}) {
  if (!title && !rightSlot) return null;
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          className="mt-[2px] h-4 w-4 shrink-0"
          style={{ color: iconColor || 'var(--mr-accent)' }}
        />
        {title && (
          <div
            className="min-w-0 text-sm font-semibold leading-snug"
            style={{ color: titleColor || 'var(--mr-fg)' }}
          >
            <RichTextMath text={title} />
          </div>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

function CodeBlock({
  code,
  lang,
  stdout,
  caption,
}: {
  code: string;
  lang?: string;
  stdout?: string[];
  caption?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <figure>
      <div className="overflow-hidden rounded-[13px] border border-slate-800 bg-[#0f172a] text-slate-100">
        <div className="flex items-start justify-between border-b border-slate-800 px-4 py-2.5 text-xs">
          <span className="inline-flex items-start gap-2 font-mono text-slate-300">
            <Terminal className="mt-[1px] h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
            <span>{lang || 'code'}</span>
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-relaxed sm:text-[13px]">
          <code>{code}</code>
        </pre>
        {stdout && stdout.length > 0 && (
          <div className="border-t border-slate-800 bg-[#090d16] px-4 py-3">
            <p className="mb-1 text-[11px] font-medium text-slate-400">Output</p>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-300">
              <code>{stdout.join('\n')}</code>
            </pre>
          </div>
        )}
      </div>
      <Caption text={caption} />
    </figure>
  );
}

function FlashcardBlock({ block }: { block: NormalizedMicroBlock }) {
  const pairs = block.pairs && block.pairs.length > 0
    ? block.pairs
    : [{ key: block.sub || block.t || 'Prompt', value: block.t || block.c || '' }];
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

  return (
    <figure>
      {block.sub && block.pairs && block.pairs.length > 0 && (
        <BlockTopHeader Icon={Layers} title={block.sub} />
      )}
      <div className="grid gap-3">
        {pairs.map((pair, idx) => {
          const isFlipped = Boolean(flippedMap[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setFlippedMap((p) => ({ ...p, [idx]: !p[idx] }))}
              aria-pressed={isFlipped}
              className="w-full cursor-pointer rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4 text-start transition-colors hover:border-[var(--mr-accent)]"
            >
              <div className="mb-2 flex items-start justify-between gap-2 text-xs text-[var(--mr-muted)]">
                <span className="inline-flex items-start gap-2 font-semibold text-[var(--mr-accent)]">
                  <Layers className="mt-[1px] h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isFlipped ? 'Answer' : 'Flashcard Prompt'}
                    {pair.meta ? ` · ${pair.meta}` : ''}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Tap to flip
                </span>
              </div>
              <div className="text-[0.96em] leading-relaxed text-[var(--mr-fg)]">
                <RichTextMath text={isFlipped ? pair.value : pair.key} paragraphs />
              </div>
            </button>
          );
        })}
      </div>
      <Caption text={block.c} />
    </figure>
  );
}

function RevealBlock({ block }: { block: NormalizedMicroBlock }) {
  const pairs = block.pairs && block.pairs.length > 0
    ? block.pairs
    : [{ key: block.sub || 'Check your understanding', value: block.t || '' }];
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({});

  return (
    <figure className="rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4">
      <BlockTopHeader
        Icon={Eye}
        title={block.sub || 'Self-Check Reveal'}
        className="mb-3"
      />
      <div className="divide-y divide-[var(--mr-border)]">
        {pairs.map((pair, idx) => {
          const isOpen = Boolean(openMap[idx]);
          return (
            <div key={idx} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 text-[0.95em] font-medium text-[var(--mr-fg)]">
                  <RichTextMath text={pair.key} />
                  {pair.meta && (
                    <p className="mt-0.5 text-xs font-normal text-[var(--mr-muted)]">
                      <RichTextMath text={pair.meta} />
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpenMap((p) => ({ ...p, [idx]: !p[idx] }))}
                  aria-expanded={isOpen}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--mr-accent)] transition-colors hover:bg-[var(--mr-surface-2)]"
                >
                  {isOpen ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isOpen ? 'Hide' : 'Reveal'}
                </button>
              </div>
              {isOpen && (
                <div className="mt-3 rounded-lg bg-[var(--mr-surface-2)]/70 px-3.5 py-2.5 text-[0.92em] leading-relaxed text-[var(--mr-fg)]">
                  <RichTextMath text={pair.value} paragraphs />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Caption text={block.c} />
    </figure>
  );
}

function AccordionBlock({ block }: { block: NormalizedMicroBlock }) {
  const pairs = block.pairs || [];
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({});

  return (
    <figure className="overflow-hidden rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)]">
      <div className="border-b border-[var(--mr-border)] bg-[var(--mr-surface-2)]/50 px-5 py-2.5">
        <BlockTopHeader
          Icon={ChevronsUpDown}
          title={block.sub || 'Details'}
          className="mb-0"
        />
      </div>
      <div className="divide-y divide-[var(--mr-border)]">
        {pairs.map((pair, idx) => {
          const isOpen = Boolean(openMap[idx]);
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenMap((p) => ({ ...p, [idx]: !p[idx] }))}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-3 px-5 py-3 text-start text-sm font-medium text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-2)]/40"
              >
                <span className="min-w-0 flex-1">
                  <RichTextMath text={pair.key} />
                  {pair.meta && (
                    <span className="ms-2 text-xs font-normal text-[var(--mr-muted)]">
                      {pair.meta}
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform ${
                    isOpen ? 'rotate-180 text-[var(--mr-accent)]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div className="border-t border-[var(--mr-border)]/60 bg-[var(--mr-bg)]/60 px-5 py-3.5 text-[0.93em] leading-relaxed text-[var(--mr-fg)]">
                  <RichTextMath text={pair.value} paragraphs />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Caption text={block.c} />
    </figure>
  );
}

export interface MicroBlockRendererV2Props {
  blocks: NormalizedMicroBlock[];
  theme: ReaderTheme;
  mcqAnswers?: Record<string, number>;
  onMcqSelect?: (qId: string, optionIdx: number) => void;
  onMcqRetry?: (qId: string) => void;
  compact?: boolean;
}

export function MicroBlockRendererV2({
  blocks,
  theme,
  mcqAnswers = {},
  onMcqSelect,
  onMcqRetry,
  compact = false,
}: MicroBlockRendererV2Props) {
  if (!blocks || blocks.length === 0) return null;

  const renderNested = (nested: NormalizedMicroBlock[]) => (
    <MicroBlockRendererV2
      blocks={nested}
      theme={theme}
      mcqAnswers={mcqAnswers}
      onMcqSelect={onMcqSelect}
      onMcqRetry={onMcqRetry}
      compact
    />
  );

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4 sm:space-y-5'}>
      {blocks.map((block, idx) => {
        const k = block.k.toLowerCase();
        const key = block.id || `mb-${k}-${idx}`;

        if (k === 'h1') {
          const anchor = block.id || headingAnchorId(block.t || '', idx);
          return (
            <h1
              key={key}
              id={anchor}
              className="scroll-mt-28 font-display text-[var(--mr-text-3xl)] font-bold leading-[1.22] tracking-[-0.025em] text-[var(--mr-fg)] [text-wrap:balance]"
            >
              <RichTextMath text={block.t} />
            </h1>
          );
        }

        if (k === 'h2') {
          const anchor = block.id || headingAnchorId(block.t || '', idx);
          return (
            <h2
              key={key}
              id={anchor}
              className="mt-8 scroll-mt-28 border-b border-[var(--mr-border)] pb-2 font-display text-[var(--mr-text-xl)] font-semibold leading-[1.28] tracking-[-0.02em] text-[var(--mr-fg)]"
            >
              <RichTextMath text={block.t} />
            </h2>
          );
        }

        if (k === 'h3') {
          const anchor = block.id || headingAnchorId(block.t || '', idx);
          return (
            <h3
              key={key}
              id={anchor}
              className="mt-6 scroll-mt-28 font-display text-[var(--mr-text-lg)] font-semibold leading-[1.32] tracking-[-0.015em] text-[var(--mr-fg)]"
            >
              <RichTextMath text={block.t} />
            </h3>
          );
        }

        if (k === 'lead') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              <div className="rounded-xl border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-5 py-4">
                {block.sub && (
                  <p className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                    <RichTextMath text={block.sub} />
                  </p>
                )}
                <RichTextMath
                  text={block.t}
                  paragraphs
                  className="space-y-2.5"
                  paragraphClassName="text-[1.03em] leading-[1.66] text-[var(--mr-fg)]"
                />
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'p' || k === 'para') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20 text-[var(--mr-fg)]">
              {block.sub && (
                <p className="mb-1 text-xs font-semibold text-[var(--mr-muted)]">
                  <RichTextMath text={block.sub} />
                </p>
              )}
              <RichTextMath text={block.t} paragraphs />
              {block.c && (
                <p className="mt-1.5 text-xs text-[var(--mr-muted)]">
                  <RichTextMath text={block.c} />
                </p>
              )}
            </div>
          );
        }

        if (k === 'quote') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <blockquote className="rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4 text-[var(--mr-fg)]">
                <div className="flex items-start gap-3">
                  <Quote
                    className="mt-[3px] h-4 w-4 shrink-0 text-[var(--mr-muted)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[1.04em] italic leading-relaxed">
                      “<RichTextMath text={block.t} />”
                    </p>
                    {block.sub && (
                      <footer className="mt-2 text-xs font-semibold not-italic text-[var(--mr-muted)]">
                        — <RichTextMath text={block.sub} />
                      </footer>
                    )}
                  </div>
                </div>
              </blockquote>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k in CALLOUT_DEFAULTS) {
          const { label, Icon } = CALLOUT_DEFAULTS[k];
          const tone = getSemanticTone(k);
          const palette = getSemanticPalette(tone, theme);
          const headingText = block.sub || label;
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <aside
                aria-label={headingText}
                style={{
                  backgroundColor: palette.bg,
                  borderColor: palette.border,
                  color: palette.bodyColor,
                }}
                className="rounded-xl border px-5 py-4"
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className="mt-[3px] h-[18px] w-[18px] shrink-0"
                    style={{ color: palette.titleColor }}
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[0.95em] font-semibold leading-snug"
                      style={{ color: palette.titleColor }}
                    >
                      <RichTextMath text={headingText} />
                    </div>
                    {block.t && (
                      <div className="mt-1.5">
                        <RichTextMath
                          text={block.t}
                          paragraphs
                          className="space-y-2.5 text-[0.95em]"
                          paragraphClassName="leading-[1.68]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </aside>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'formula' || k === 'math') {
          const palette = getSemanticPalette('definition', theme);
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div
                style={{
                  backgroundColor: palette.bg,
                  borderColor: palette.border,
                  color: palette.bodyColor,
                }}
                className="rounded-[13px] border px-5 py-4"
              >
                <div className="flex items-start gap-2.5">
                  <BookMarked
                    className="mt-[2px] h-4 w-4 shrink-0"
                    style={{ color: palette.titleColor }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="mb-2 text-xs font-semibold leading-snug"
                      style={{ color: palette.titleColor }}
                    >
                      <RichTextMath text={block.sub || 'Key Formula'} />
                    </div>
                    {block.t && <DisplayFormula tex={block.t} className="py-1" />}
                    {block.pairs && block.pairs.length > 0 && (
                      <dl className="mt-3 grid gap-2 border-t border-[var(--mr-border)] pt-3 text-xs sm:grid-cols-2">
                        {block.pairs.map((p, pIdx) => (
                          <div key={pIdx} className="flex items-baseline gap-2">
                            <dt className="shrink-0 font-semibold text-[var(--mr-fg)]">
                              <RichTextMath text={p.key} />
                            </dt>
                            <dd className="text-[var(--mr-muted)]">
                              <RichTextMath text={p.value} />
                              {p.meta ? ` (${p.meta})` : ''}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                </div>
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'code') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <CodeBlock
                code={block.t || ''}
                lang={block.lang || block.sub}
                stdout={block.items}
                caption={block.c}
              />
            </div>
          );
        }

        if (k === 'diff') {
          const before = block.items?.[0] ?? block.pairs?.[0]?.key ?? block.t ?? '';
          const after = block.items?.[1] ?? block.pairs?.[0]?.value ?? '';
          const extraNote = block.items && block.items.length > 2 ? block.items.slice(2).join('\n') : undefined;
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <BlockTopHeader Icon={GitCompare} title={block.sub || 'Before & After'} className="mb-2" />
              <div className="grid gap-3 sm:grid-cols-2">
                <div
                  className="overflow-hidden rounded-[12px] border"
                  style={{
                    backgroundColor: theme === 'dark' ? '#2B1419' : theme === 'sepia' ? '#F9EBE6' : '#FFF7F7',
                    borderColor: theme === 'dark' ? '#6E2434' : theme === 'sepia' ? '#E6BDB5' : '#FECDD3',
                  }}
                >
                  <div
                    className="border-b px-3.5 py-1.5 text-[11px] font-semibold"
                    style={{
                      borderColor: theme === 'dark' ? '#6E2434' : theme === 'sepia' ? '#E6BDB5' : '#FECDD3',
                      color: theme === 'dark' ? '#FDA4AF' : '#9F1239',
                    }}
                  >
                    Before
                  </div>
                  <pre className="overflow-x-auto px-3.5 py-3 font-mono text-xs leading-relaxed text-[var(--mr-fg)]">
                    <code>{before}</code>
                  </pre>
                </div>
                <div
                  className="overflow-hidden rounded-[12px] border"
                  style={{
                    backgroundColor: theme === 'dark' ? '#0F2622' : theme === 'sepia' ? '#EDF4EA' : '#F2FBF9',
                    borderColor: theme === 'dark' ? '#1F5C4E' : theme === 'sepia' ? '#BBD4B6' : '#A7F3D0',
                  }}
                >
                  <div
                    className="border-b px-3.5 py-1.5 text-[11px] font-semibold"
                    style={{
                      borderColor: theme === 'dark' ? '#1F5C4E' : theme === 'sepia' ? '#BBD4B6' : '#A7F3D0',
                      color: theme === 'dark' ? '#6EE7B7' : '#065F46',
                    }}
                  >
                    After
                  </div>
                  <pre className="overflow-x-auto px-3.5 py-3 font-mono text-xs leading-relaxed text-[var(--mr-fg)]">
                    <code>{after}</code>
                  </pre>
                </div>
              </div>
              {extraNote && (
                <p className="mt-2 text-xs text-[var(--mr-muted)]">
                  <RichTextMath text={extraNote} />
                </p>
              )}
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'ul' || k === 'list' || k === 'ol' || k === 'olist') {
          const isOrdered = k === 'ol' || k === 'olist';
          const Tag = isOrdered ? 'ol' : 'ul';
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <BlockTopHeader
                  Icon={isOrdered ? ListOrdered : ListChecks}
                  title={block.sub}
                  className="mb-2"
                />
              )}
              <Tag
                className={`space-y-2 ps-6 leading-[1.68] text-[var(--mr-fg)] ${
                  isOrdered ? 'list-decimal' : 'list-disc'
                }`}
              >
                {(block.items || []).map((item, i) => (
                  <li key={i}>
                    <RichTextMath text={item} />
                  </li>
                ))}
              </Tag>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'steps') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={ListOrdered} title={block.sub} />}
              <ol className="space-y-2.5">
                {(block.items || []).map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-[12px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-4 py-3"
                  >
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--mr-surface-2)] text-xs font-semibold tabular-nums text-[var(--mr-accent)]">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 text-[0.95em] leading-relaxed text-[var(--mr-fg)]">
                      <RichTextMath text={item} />
                    </div>
                  </li>
                ))}
              </ol>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'leadin' || k === 'oleadin') {
          const isOrdered = k === 'oleadin';
          const Tag = isOrdered ? 'ol' : 'ul';
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <BlockTopHeader
                  Icon={isOrdered ? ListOrdered : ListChecks}
                  title={block.sub}
                />
              )}
              <Tag className="list-none space-y-2">
                {(block.pairs || []).map((p, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-[12px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-4 py-2.5 text-[0.95em] leading-relaxed"
                  >
                    {isOrdered ? (
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--mr-surface-2)] text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
                        {i + 1}
                      </span>
                    ) : (
                      <span
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mr-accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1 text-[var(--mr-fg)]">
                      <strong className="font-semibold">
                        <RichTextMath text={p.key} />
                      </strong>
                      {p.value && (
                        <span className="text-[var(--mr-muted)]">
                          {' '}(<RichTextMath text={p.value} />)
                        </span>
                      )}
                      {p.meta && (
                        <span>
                          : <RichTextMath text={p.meta} />
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </Tag>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'tree') {
          const lines = block.items || [];
          const hasStructuredSeparators = lines.some((l) => l.includes(' :: '));
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className="overflow-hidden rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)]">
                <div className="border-b border-[var(--mr-border)] bg-[var(--mr-surface-2)]/50 px-4 py-2.5">
                  <BlockTopHeader
                    Icon={GitFork}
                    title={block.sub || 'Concept Hierarchy'}
                    className="mb-0"
                  />
                </div>
                {hasStructuredSeparators ? (
                  <div className="overflow-x-auto px-4 py-3.5 text-[0.9em] leading-relaxed">
                    <ul className="space-y-1.5">
                      {lines.map((rawLine, lIdx) => {
                        const leadingSpaces = rawLine.match(/^(\s*)/)?.[1].length || 0;
                        const depth = Math.min(4, Math.floor(leadingSpaces / 2));
                        const trimmed = rawLine.trim();
                        const [labelPart, ...descParts] = trimmed.split(' :: ');
                        const descPart = descParts.join(' — ').trim();
                        return (
                          <li
                            key={lIdx}
                            style={{ paddingInlineStart: `${depth * 18}px` }}
                            className="flex items-start gap-2"
                          >
                            {depth > 0 && (
                              <span
                                className="mt-[2px] shrink-0 font-mono text-xs text-[var(--mr-muted)]"
                                aria-hidden="true"
                              >
                                ↳
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <span
                                className={
                                  depth === 0
                                    ? 'font-semibold text-[var(--mr-accent)]'
                                    : depth === 1
                                      ? 'font-semibold text-[var(--mr-fg)]'
                                      : 'font-medium text-[var(--mr-fg)]'
                                }
                              >
                                <RichTextMath text={labelPart} />
                              </span>
                              {descPart && (
                                <span className="text-[var(--mr-muted)]">
                                  {' — '}
                                  <RichTextMath text={descPart} />
                                </span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <pre className="overflow-x-auto px-4 py-3.5 font-mono text-xs leading-[1.85] text-[var(--mr-fg)] sm:text-[13px]">
                    <code>{lines.join('\n')}</code>
                  </pre>
                )}
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'kv' || k === 'compare' || k === 'parallel') {
          const isCompare = k === 'compare' || k === 'parallel';
          const pairs = block.pairs || [];
          const hasThreeCols = pairs.some((p) => Boolean(p.meta));
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className="overflow-hidden rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)]">
                <div className="border-b border-[var(--mr-border)] bg-[var(--mr-surface-2)]/50 px-4 py-2.5">
                  <BlockTopHeader
                    Icon={isCompare ? Columns2 : SlidersHorizontal}
                    title={block.sub || (isCompare ? 'Comparison' : 'Key Facts')}
                    className="mb-0"
                  />
                </div>
                {isCompare && (block.leftTitle || block.rightTitle) && (
                  <div
                    className={`hidden border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-4 py-2 text-xs font-semibold text-[var(--mr-accent)] sm:grid ${
                      hasThreeCols
                        ? 'sm:grid-cols-[1.1fr_1.2fr_1.2fr] sm:gap-4'
                        : 'sm:grid-cols-2 sm:gap-4'
                    }`}
                  >
                    {hasThreeCols && <span className="text-[var(--mr-muted)]">Feature</span>}
                    <span>{block.leftTitle || 'Column A'}</span>
                    <span>{block.rightTitle || 'Column B'}</span>
                  </div>
                )}
                <div className="divide-y divide-[var(--mr-border)]">
                  {pairs.map((pair, pIdx) => (
                    <div
                      key={pIdx}
                      className={`grid gap-1.5 px-4 py-3 text-[0.93em] ${
                        hasThreeCols
                          ? 'sm:grid-cols-[1.1fr_1.2fr_1.2fr] sm:gap-4'
                          : isCompare
                            ? 'sm:grid-cols-2 sm:gap-4'
                            : 'sm:grid-cols-[200px_1fr] sm:gap-4'
                      }`}
                    >
                      <div className="font-semibold text-[var(--mr-fg)]">
                        <RichTextMath text={pair.key} />
                      </div>
                      <div className="leading-relaxed text-[var(--mr-fg)]">
                        {hasThreeCols && block.leftTitle && (
                          <span className="me-1.5 text-xs font-semibold text-[var(--mr-accent)] sm:hidden">
                            {block.leftTitle}:
                          </span>
                        )}
                        <RichTextMath text={pair.value} />
                      </div>
                      {pair.meta && (
                        <div className="leading-relaxed text-[var(--mr-fg)]">
                          {hasThreeCols && block.rightTitle && (
                            <span className="me-1.5 text-xs font-semibold text-[var(--mr-accent)] sm:hidden">
                              {block.rightTitle}:
                            </span>
                          )}
                          <RichTextMath text={pair.meta} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'timeline' || k === 'flow' || k === 'derivation') {
          const RailIcon = k === 'timeline' ? Clock : k === 'derivation' ? Sigma : Workflow;
          const defaultLabel =
            k === 'timeline' ? 'Timeline' : k === 'derivation' ? 'Step-by-Step Derivation' : 'Process Flow';
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className="rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4">
                <BlockTopHeader
                  Icon={RailIcon}
                  title={block.sub || defaultLabel}
                  className="mb-4"
                />
                <ol className="relative space-y-4">
                  {(block.pairs || []).map((pair, i, arr) => (
                    <li key={i} className="relative flex items-start gap-3.5">
                      {i < arr.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute start-[11px] top-6 bottom-[-18px] w-px bg-[var(--mr-border)]"
                        />
                      )}
                      <span className="relative z-10 mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--mr-border)] bg-[var(--mr-bg)] text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 pb-0.5">
                        <div className="text-[0.95em] font-semibold text-[var(--mr-fg)]">
                          {k === 'derivation' ? (
                            <RichTextMath text={pair.key.includes('$') ? pair.key : `$$${pair.key}$$`} />
                          ) : (
                            <RichTextMath text={pair.key} />
                          )}
                        </div>
                        {pair.value && (
                          <div className="mt-0.5 text-[0.9em] leading-relaxed text-[var(--mr-muted)]">
                            <RichTextMath text={pair.value} />
                          </div>
                        )}
                        {pair.meta && (
                          <p className="mt-1 text-xs text-[var(--mr-muted)]">
                            <RichTextMath text={pair.meta} />
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'dialogue') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <BlockTopHeader
                Icon={MessageSquare}
                title={block.sub || 'Dialogue'}
                className="mb-2.5"
              />
              <div className="space-y-2.5">
                {(block.pairs || []).map((line, i) => {
                  const isAlt = i % 2 === 1;
                  return (
                    <div
                      key={i}
                      className={`rounded-[13px] border border-[var(--mr-border)] px-4 py-3 ${
                        isAlt ? 'ms-6 bg-[var(--mr-surface-2)]/50 sm:ms-10' : 'me-6 bg-[var(--mr-surface)] sm:me-10'
                      }`}
                    >
                      <p className="mb-0.5 text-xs font-semibold text-[var(--mr-accent)]">
                        <RichTextMath text={line.key} />
                        {line.meta && (
                          <span className="ms-2 font-normal text-[var(--mr-muted)]">
                            {line.meta}
                          </span>
                        )}
                      </p>
                      <div className="text-[0.94em] leading-relaxed text-[var(--mr-fg)]">
                        <RichTextMath text={line.value} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'quadrant') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={LayoutGrid} title={block.sub} />}
              <div className="grid gap-3 sm:grid-cols-2">
                {(block.pairs || []).map((q, i) => (
                  <div
                    key={i}
                    className="rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-4 py-3.5"
                  >
                    <p className="text-sm font-semibold text-[var(--mr-fg)]">
                      <RichTextMath text={q.key} />
                    </p>
                    <div className="mt-1.5 text-[0.9em] leading-relaxed text-[var(--mr-muted)]">
                      <RichTextMath text={q.value} />
                    </div>
                    {q.meta && (
                      <p className="mt-2 text-xs text-[var(--mr-accent)]">
                        <RichTextMath text={q.meta} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'stats') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              {block.sub && <BlockTopHeader Icon={BarChart3} title={block.sub} />}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(block.pairs || []).map((st, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] px-4 py-3.5"
                  >
                    <p className="text-xs font-medium text-[var(--mr-muted)]">
                      <RichTextMath text={st.key} />
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--mr-fg)]">
                      <RichTextMath text={st.value} />
                    </p>
                    {st.meta && (
                      <p className="mt-1 text-xs text-[var(--mr-muted)]">
                        <RichTextMath text={st.meta} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'table') {
          const headers = block.headers || [];
          const rows = block.rows || [];
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)]">
                {block.sub && (
                  <div className="border-b border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-4 py-2.5">
                    <BlockTopHeader Icon={Table2} title={block.sub} className="mb-0" />
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-start text-[0.9em] tabular-nums">
                    {headers.length > 0 && (
                      <thead className="sticky top-0 bg-[var(--mr-surface-subtle)]">
                        <tr className="border-b border-[var(--mr-border)]">
                          {headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-4 py-2.5 text-start font-mono text-xs font-semibold text-[var(--mr-fg)]"
                            >
                              <RichTextMath text={h} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody className="divide-y divide-[var(--mr-border)]">
                      {rows.map((row, rIdx) => (
                        <tr key={rIdx} className="even:bg-[var(--mr-surface-subtle)]">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-4 py-2.5 align-top leading-relaxed text-[var(--mr-fg)]"
                            >
                              <RichTextMath text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'flashcard') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <FlashcardBlock block={block} />
            </div>
          );
        }

        if (k === 'reveal') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <RevealBlock block={block} />
            </div>
          );
        }

        if (k === 'accordion') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <AccordionBlock block={block} />
            </div>
          );
        }

        if (k === 'mcq' && block.mcq) {
          const q = block.mcq;
          return (
            <div key={key} className="scroll-mt-20">
              <McqCard
                question={q}
                index={idx}
                sectionLabel={`Quick Check · ${q.id.toUpperCase()}`}
                selectedOption={mcqAnswers[q.id]}
                onSelect={(optIdx) => onMcqSelect?.(q.id, optIdx)}
                onRetry={() => onMcqRetry?.(q.id)}
                theme={theme}
                renderBlocks={renderNested}
              />
              {block.c && (
                <p className="mt-1.5 text-xs text-[var(--mr-muted)]">
                  <RichTextMath text={block.c} />
                </p>
              )}
            </div>
          );
        }

        if (k === 'svg' && block.t) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={Shapes} title={block.sub} className="mb-2" />}
              <SvgVisualBlock svg={block.t} theme={theme} title={block.sub || block.c} />
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'chart' && block.chart) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={BarChart3} title={block.sub} className="mb-2" />}
              <ChartVisualBlock spec={block.chart} title={block.sub} />
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'plot' && block.plot) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={TrendingUp} title={block.sub} className="mb-2" />}
              <PlotVisualBlock spec={block.plot} title={block.sub} />
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'geo' && block.geo) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && <BlockTopHeader Icon={Compass} title={block.sub} className="mb-2" />}
              <GeoVisualBlock spec={block.geo} title={block.sub} />
              <Caption text={block.c} />
            </figure>
          );
        }

        if ((k === 'mermaid' || k === 'smiles' || k === 'abc') && block.t) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <NotationVisualBlock kind={k} source={block.t} title={block.sub} />
              <Caption text={block.c} />
            </figure>
          );
        }

        if (k === 'html5' && block.t) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <Html5WidgetBlock
                html={block.t}
                theme={theme}
                title={block.sub}
                height={block.height}
              />
              <Caption text={block.c} />
            </figure>
          );
        }

        return (
          <figure key={key} id={block.id} className="scroll-mt-20">
            <div className="rounded-[13px] border border-[var(--mr-border)] bg-[var(--mr-surface)] px-5 py-4 text-sm">
              <BlockTopHeader
                Icon={Box}
                title={block.sub || `Block (${block.k})`}
                rightSlot={<span className="font-mono text-[11px] text-[var(--mr-muted)]">{block.k}</span>}
                className="mb-2"
              />
              {block.t && (
                <RichTextMath text={block.t} paragraphs className="space-y-2 text-[var(--mr-fg)]" />
              )}
              {block.items && block.items.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 ps-5 text-[var(--mr-fg)]">
                  {block.items.map((it, i) => (
                    <li key={i}><RichTextMath text={it} /></li>
                  ))}
                </ul>
              )}
              {block.pairs && block.pairs.length > 0 && (
                <dl className="mt-2 space-y-1.5 text-xs">
                  {block.pairs.map((p, i) => (
                    <div key={i} className="flex gap-2">
                      <dt className="font-semibold text-[var(--mr-fg)]">{p.key}:</dt>
                      <dd className="text-[var(--mr-muted)]">{p.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {!block.t && !block.items?.length && !block.pairs?.length && block.rawFallback !== undefined && (
                <pre className="mt-2 overflow-x-auto rounded-lg bg-[var(--mr-bg)] p-3 font-mono text-xs text-[var(--mr-muted)]">
                  <code>{JSON.stringify(block.rawFallback, null, 2)}</code>
                </pre>
              )}
            </div>
            <Caption text={block.c} />
          </figure>
        );
      })}
    </div>
  );
}
