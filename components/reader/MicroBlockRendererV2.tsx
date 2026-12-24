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

function Caption({ text, padMobile = false }: { text?: string; padMobile?: boolean }) {
  if (!text) return null;
  return (
    <figcaption
      className={`mt-1.5 text-xs leading-[1.4] text-[var(--mr-muted)] sm:leading-[1.5] ${
        padMobile ? 'px-3 sm:px-0' : ''
      }`}
    >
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
  className = 'mb-2',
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
    <div className={`flex items-start justify-between gap-2.5 ${className}`}>
      <div
        className="min-w-0 flex-1 text-sm font-semibold leading-[1.35]"
        style={{ color: titleColor || 'var(--mr-fg)' }}
      >
        <Icon
          className="me-1.5 inline-block h-4 w-4 align-[-3px]"
          style={{ color: iconColor || 'var(--mr-accent)' }}
        />
        {title && <RichTextMath text={title} />}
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
  compact = false,
}: {
  code: string;
  lang?: string;
  stdout?: string[];
  caption?: string;
  compact?: boolean;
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
      <div
        className={`overflow-hidden border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-fg)] ${
          compact
            ? 'rounded-xl border'
            : 'rounded-none border-x-0 border-y sm:rounded-[13px] sm:border'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--mr-border)] px-3 py-2 text-xs sm:px-4">
          <span className="font-mono font-semibold text-[var(--mr-fg)]">
            <Terminal className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px] text-[var(--mr-accent)]" aria-hidden="true" />
            {lang || 'code'}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--mr-fg)] transition-colors hover:border-[var(--mr-accent)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[var(--mr-success)]" aria-hidden="true" />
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
        <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[12.5px] leading-[1.48] sm:px-4 sm:py-3.5 sm:text-[13px] sm:leading-[1.58]">
          <code>{code}</code>
        </pre>
        {stdout && stdout.length > 0 && (
          <div className="border-t border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2.5 sm:px-4 sm:py-3">
            <p className="mb-1 font-mono text-[11px] font-semibold text-[var(--mr-muted)]">Output</p>
            <pre className="overflow-x-auto font-mono text-xs leading-[1.46] text-[var(--mr-accent-2)] sm:leading-[1.55]">
              <code>{stdout.join('\n')}</code>
            </pre>
          </div>
        )}
      </div>
      <Caption text={caption} padMobile={!compact} />
    </figure>
  );
}

function FlashcardBlock({
  block,
  compact = false,
}: {
  block: NormalizedMicroBlock;
  compact?: boolean;
}) {
  const pairs = block.pairs && block.pairs.length > 0
    ? block.pairs
    : [{ key: block.sub || block.t || 'Prompt', value: block.t || block.c || '' }];
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});

  return (
    <figure>
      {block.sub && block.pairs && block.pairs.length > 0 && (
        <div className={compact ? '' : 'px-3 sm:px-0'}>
          <BlockTopHeader Icon={Layers} title={block.sub} />
        </div>
      )}
      <div className="grid gap-2.5">
        {pairs.map((pair, idx) => {
          const isFlipped = Boolean(flippedMap[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setFlippedMap((p) => ({ ...p, [idx]: !p[idx] }))}
              aria-pressed={isFlipped}
              className={`w-full cursor-pointer border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-3 py-3 text-start transition-colors hover:border-[var(--mr-accent)] sm:px-5 sm:py-3.5 ${
                compact
                  ? 'rounded-xl border'
                  : 'rounded-none border-x-0 border-y sm:rounded-[13px] sm:border'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[var(--mr-muted)]">
                <span className="font-semibold text-[var(--mr-accent)]">
                  <Layers className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
                  {isFlipped ? 'Answer' : 'Flashcard Prompt'}
                  {pair.meta ? ` · ${pair.meta}` : ''}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Tap to flip
                </span>
              </div>
              <div className="text-[0.96em] leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.56]">
                <RichTextMath text={isFlipped ? pair.value : pair.key} paragraphs />
              </div>
            </button>
          );
        })}
      </div>
      <Caption text={block.c} padMobile={!compact} />
    </figure>
  );
}

function RevealBlock({
  block,
  compact = false,
}: {
  block: NormalizedMicroBlock;
  compact?: boolean;
}) {
  const pairs = block.pairs && block.pairs.length > 0
    ? block.pairs
    : [{ key: block.sub || 'Check your understanding', value: block.t || '' }];
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({});

  return (
    <figure
      className={`border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-3 sm:px-5 sm:py-4 ${
        compact
          ? 'rounded-xl border'
          : 'rounded-none border-x-0 border-y sm:rounded-[13px] sm:border'
      }`}
    >
      <BlockTopHeader
        Icon={Eye}
        title={block.sub || 'Self-Check Reveal'}
        className="mb-2.5"
      />
      <div className="divide-y divide-[var(--mr-border)]">
        {pairs.map((pair, idx) => {
          const isOpen = Boolean(openMap[idx]);
          return (
            <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 text-[0.95em] font-medium leading-[1.42] text-[var(--mr-fg)] sm:leading-[1.52]">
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
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--mr-accent-border)] bg-[var(--mr-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--mr-accent)] transition-colors hover:border-[var(--mr-accent)]"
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
                <div className="mt-2.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 text-[0.92em] leading-[1.44] text-[var(--mr-fg)] sm:px-3.5 sm:py-2.5 sm:leading-[1.54]">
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

function AccordionBlock({
  block,
  compact = false,
}: {
  block: NormalizedMicroBlock;
  compact?: boolean;
}) {
  const pairs = block.pairs || [];
  const [openMap, setOpenMap] = useState<Record<number, boolean>>({});

  return (
    <figure
      className={`overflow-hidden border-[var(--mr-border)] bg-[var(--mr-bg)] ${
        compact
          ? 'rounded-xl border'
          : 'rounded-none border-x-0 border-y sm:rounded-[13px] sm:border'
      }`}
    >
      <div className="border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 sm:px-5 sm:py-2.5">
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
                className="flex w-full items-start justify-between gap-2.5 px-3 py-2.5 text-start text-sm font-medium leading-[1.38] text-[var(--mr-fg)] transition-colors hover:text-[var(--mr-accent)] sm:px-5 sm:py-3"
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
                <div className="border-t border-[var(--mr-border)]/70 bg-[var(--mr-bg)] px-3 py-2.5 text-[0.93em] leading-[1.44] text-[var(--mr-fg)] sm:px-5 sm:py-3 sm:leading-[1.54]">
                  <RichTextMath text={pair.value} paragraphs />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Caption text={block.c} padMobile={!compact} />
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

  const prosePad = compact ? '' : 'px-3 sm:px-0';
  const boxEdge = compact
    ? 'rounded-xl border'
    : 'rounded-none border-x-0 border-y sm:rounded-[13px] sm:border';
  const accentBoxEdge = compact
    ? 'rounded-xl border'
    : 'rounded-none border-x-0 border-y sm:rounded-xl sm:border';

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3 sm:space-y-4'}>
      {blocks.map((block, idx) => {
        const k = block.k.toLowerCase();
        const key = block.id || `mb-${k}-${idx}`;

        if (k === 'h1') {
          const anchor = block.id || headingAnchorId(block.t || '', idx);
          return (
            <h1
              key={key}
              id={anchor}
              className={`scroll-mt-28 font-display text-[var(--mr-text-3xl)] font-bold leading-[1.2] tracking-[-0.025em] text-[var(--mr-fg)] [text-wrap:balance] ${prosePad}`}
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
              className={`mt-6 scroll-mt-28 border-b border-[var(--mr-border)] pb-1.5 font-display text-[var(--mr-text-xl)] font-semibold leading-[1.24] tracking-[-0.02em] text-[var(--mr-fg)] sm:mt-8 sm:pb-2 ${prosePad}`}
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
              className={`mt-4 scroll-mt-28 font-display text-[var(--mr-text-lg)] font-semibold leading-[1.28] tracking-[-0.015em] text-[var(--mr-fg)] sm:mt-6 ${prosePad}`}
            >
              <RichTextMath text={block.t} />
            </h3>
          );
        }

        if (k === 'lead') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              <div
                className={`border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-3 py-2.5 sm:px-5 sm:py-4 ${accentBoxEdge}`}
              >
                {block.sub && (
                  <p className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                    <RichTextMath text={block.sub} />
                  </p>
                )}
                <RichTextMath
                  text={block.t}
                  paragraphs
                  className="space-y-2"
                  paragraphClassName="text-[1.02em] leading-[1.46] text-[var(--mr-fg)] sm:leading-[1.58]"
                />
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'p' || k === 'para') {
          return (
            <div key={key} id={block.id} className={`scroll-mt-20 text-[var(--mr-fg)] ${prosePad}`}>
              {block.sub && (
                <p className="mb-1 text-xs font-semibold text-[var(--mr-muted)]">
                  <RichTextMath text={block.sub} />
                </p>
              )}
              <RichTextMath text={block.t} paragraphs />
              {block.c && (
                <p className="mt-1 text-xs text-[var(--mr-muted)]">
                  <RichTextMath text={block.c} />
                </p>
              )}
            </div>
          );
        }

        if (k === 'quote') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <blockquote
                className={`border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] px-3 py-2.5 text-[var(--mr-fg)] sm:px-5 sm:py-3.5 ${accentBoxEdge}`}
              >
                <p className="text-[1.02em] italic leading-[1.46] sm:leading-[1.58]">
                  <Quote
                    className="me-1.5 inline-block h-4 w-4 align-[-2px] text-[var(--mr-accent)]"
                    aria-hidden="true"
                  />
                  “<RichTextMath text={block.t} />”
                </p>
                {block.sub && (
                  <footer className="mt-1.5 text-xs font-semibold not-italic text-[var(--mr-muted)]">
                    — <RichTextMath text={block.sub} />
                  </footer>
                )}
              </blockquote>
              <Caption text={block.c} padMobile={!compact} />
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
                className={`px-3 py-2.5 sm:px-5 sm:py-3.5 ${accentBoxEdge}`}
              >
                <div
                  className="text-[0.95em] font-semibold leading-[1.35]"
                  style={{ color: palette.titleColor }}
                >
                  <Icon
                    className="me-1.5 inline-block h-[17px] w-[17px] align-[-3px]"
                    style={{ color: palette.titleColor }}
                  />
                  <RichTextMath text={headingText} />
                </div>
                {block.t && (
                  <div className="mt-1">
                    <RichTextMath
                      text={block.t}
                      paragraphs
                      className="space-y-2 text-[0.95em]"
                      paragraphClassName="leading-[1.44] sm:leading-[1.56]"
                    />
                  </div>
                )}
              </aside>
              <Caption text={block.c} padMobile={!compact} />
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
                className={`px-3 py-2.5 sm:px-5 sm:py-3.5 ${accentBoxEdge}`}
              >
                <div
                  className="mb-1.5 text-xs font-semibold leading-[1.35]"
                  style={{ color: palette.titleColor }}
                >
                  <BookMarked
                    className="me-1.5 inline-block h-4 w-4 align-[-3px]"
                    style={{ color: palette.titleColor }}
                    aria-hidden="true"
                  />
                  <RichTextMath text={block.sub || 'Key Formula'} />
                </div>
                {block.t && <DisplayFormula tex={block.t} className="py-1" />}
                {block.pairs && block.pairs.length > 0 && (
                  <dl className="mt-2.5 grid gap-1.5 border-t border-[var(--mr-border)] pt-2.5 text-xs leading-[1.42] sm:grid-cols-2 sm:gap-2">
                    {block.pairs.map((p, pIdx) => (
                      <div key={pIdx} className="flex items-baseline gap-1.5">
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
              <Caption text={block.c} padMobile={!compact} />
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
                compact={compact}
              />
            </div>
          );
        }

        if (k === 'diff') {
          const before = block.items?.[0] ?? block.pairs?.[0]?.key ?? block.t ?? '';
          const after = block.items?.[1] ?? block.pairs?.[0]?.value ?? '';
          const extraNote = block.items && block.items.length > 2 ? block.items.slice(2).join('\n') : undefined;
          const beforeBg = theme === 'dark' ? 'rgba(251, 113, 133, 0.08)' : theme === 'sepia' ? 'rgba(190, 18, 60, 0.055)' : 'rgba(225, 29, 72, 0.05)';
          const beforeBorder = theme === 'dark' ? 'rgba(251, 113, 133, 0.28)' : theme === 'sepia' ? '#E6BDB5' : '#FECDD3';
          const beforeColor = theme === 'dark' ? '#FDA4AF' : '#9F1239';
          const afterBg = theme === 'dark' ? 'rgba(52, 211, 153, 0.08)' : theme === 'sepia' ? 'rgba(4, 120, 87, 0.05)' : 'rgba(5, 150, 105, 0.05)';
          const afterBorder = theme === 'dark' ? 'rgba(52, 211, 153, 0.28)' : theme === 'sepia' ? '#BBD4B6' : '#A7F3D0';
          const afterColor = theme === 'dark' ? '#6EE7B7' : '#065F46';
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className={prosePad}>
                <BlockTopHeader Icon={GitCompare} title={block.sub || 'Before & After'} className="mb-1.5" />
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                <div
                  className={`overflow-hidden ${boxEdge}`}
                  style={{
                    backgroundColor: beforeBg,
                    borderColor: beforeBorder,
                  }}
                >
                  <div
                    className="border-b px-3 py-1.5 text-[11px] font-semibold"
                    style={{ borderColor: beforeBorder, color: beforeColor }}
                  >
                    Before
                  </div>
                  <pre className="overflow-x-auto px-3 py-2.5 font-mono text-xs leading-[1.45] text-[var(--mr-fg)] sm:px-3.5 sm:py-3 sm:leading-[1.54]">
                    <code>{before}</code>
                  </pre>
                </div>
                <div
                  className={`overflow-hidden ${boxEdge}`}
                  style={{
                    backgroundColor: afterBg,
                    borderColor: afterBorder,
                  }}
                >
                  <div
                    className="border-b px-3 py-1.5 text-[11px] font-semibold"
                    style={{ borderColor: afterBorder, color: afterColor }}
                  >
                    After
                  </div>
                  <pre className="overflow-x-auto px-3 py-2.5 font-mono text-xs leading-[1.45] text-[var(--mr-fg)] sm:px-3.5 sm:py-3 sm:leading-[1.54]">
                    <code>{after}</code>
                  </pre>
                </div>
              </div>
              {extraNote && (
                <p className={`mt-1.5 text-xs text-[var(--mr-muted)] ${prosePad}`}>
                  <RichTextMath text={extraNote} />
                </p>
              )}
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'ul' || k === 'list' || k === 'ol' || k === 'olist') {
          const isOrdered = k === 'ol' || k === 'olist';
          const Tag = isOrdered ? 'ol' : 'ul';
          return (
            <figure key={key} id={block.id} className={`scroll-mt-20 ${prosePad}`}>
              {block.sub && (
                <BlockTopHeader
                  Icon={isOrdered ? ListOrdered : ListChecks}
                  title={block.sub}
                  className="mb-1.5"
                />
              )}
              <Tag
                className={`space-y-1.5 ps-5 leading-[1.44] text-[var(--mr-fg)] sm:space-y-2 sm:ps-6 sm:leading-[1.56] ${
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
            <figure key={key} id={block.id} className={`scroll-mt-20 ${prosePad}`}>
              {block.sub && (
                <BlockTopHeader Icon={ListOrdered} title={block.sub} className="mb-1.5" />
              )}
              <ol className="list-none space-y-2">
                {(block.items || []).map((item, i) => (
                  <li
                    key={i}
                    className="text-[0.95em] leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]"
                  >
                    <span className="me-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] align-[1px] font-mono text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
                      {i + 1}
                    </span>
                    <RichTextMath text={item} />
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
            <figure key={key} id={block.id} className={`scroll-mt-20 ${prosePad}`}>
              {block.sub && (
                <BlockTopHeader
                  Icon={isOrdered ? ListOrdered : ListChecks}
                  title={block.sub}
                  className="mb-1.5"
                />
              )}
              <Tag className="list-none space-y-2">
                {(block.pairs || []).map((p, i) => (
                  <li
                    key={i}
                    className="text-[0.95em] leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]"
                  >
                    {isOrdered ? (
                      <span className="me-2 inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] align-[1px] font-mono text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
                        {i + 1}
                      </span>
                    ) : (
                      <span
                        className="me-2 inline-block h-1.5 w-1.5 rounded-full bg-[var(--mr-accent)] align-middle"
                        aria-hidden="true"
                      />
                    )}
                    <strong className="font-semibold">
                      <RichTextMath text={p.key} />
                    </strong>
                    {p.meta ? (
                      <>
                        {p.value && (
                          <span className="text-[var(--mr-muted)]">
                            {' '}(<RichTextMath text={p.value} />)
                          </span>
                        )}
                        <span>
                          : <RichTextMath text={p.meta} />
                        </span>
                      </>
                    ) : (
                      p.value && (
                        <span>
                          : <RichTextMath text={p.value} />
                        </span>
                      )
                    )}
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
              <div className={`overflow-hidden border-[var(--mr-border)] bg-[var(--mr-bg)] ${boxEdge}`}>
                <div className="border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 sm:px-4 sm:py-2.5">
                  <BlockTopHeader
                    Icon={GitFork}
                    title={block.sub || 'Concept Hierarchy'}
                    className="mb-0"
                  />
                </div>
                {hasStructuredSeparators ? (
                  <div className="overflow-x-auto px-3 py-2.5 text-[0.9em] leading-[1.42] sm:px-4 sm:py-3.5 sm:leading-[1.52]">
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
                            style={{ paddingInlineStart: `${depth * 14}px` }}
                          >
                            {depth > 0 && (
                              <span
                                className="me-1.5 font-mono text-xs text-[var(--mr-muted)]"
                                aria-hidden="true"
                              >
                                ↳
                              </span>
                            )}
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
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <pre className="overflow-x-auto px-3 py-2.5 font-mono text-xs leading-[1.6] text-[var(--mr-fg)] sm:px-4 sm:py-3.5 sm:text-[13px] sm:leading-[1.75]">
                    <code>{lines.join('\n')}</code>
                  </pre>
                )}
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'kv' || k === 'compare' || k === 'parallel') {
          const isCompare = k === 'compare' || k === 'parallel';
          const pairs = block.pairs || [];
          const hasThreeCols = pairs.some((p) => Boolean(p.meta));
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className={`overflow-hidden border-[var(--mr-border)] bg-[var(--mr-bg)] ${boxEdge}`}>
                <div className="border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 sm:px-4 sm:py-2.5">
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
                      className={`grid gap-1 px-3 py-2.5 text-[0.93em] sm:px-4 sm:py-3 ${
                        hasThreeCols
                          ? 'sm:grid-cols-[1.1fr_1.2fr_1.2fr] sm:gap-4'
                          : isCompare
                            ? 'sm:grid-cols-2 sm:gap-4'
                            : 'sm:grid-cols-[200px_1fr] sm:gap-4'
                      }`}
                    >
                      <div className="font-semibold leading-[1.38] text-[var(--mr-fg)]">
                        <RichTextMath text={pair.key} />
                      </div>
                      <div className="leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]">
                        {hasThreeCols && block.leftTitle && (
                          <span className="me-1.5 text-xs font-semibold text-[var(--mr-accent)] sm:hidden">
                            {block.leftTitle}:
                          </span>
                        )}
                        <RichTextMath text={pair.value} />
                      </div>
                      {pair.meta && (
                        <div className="leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]">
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
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'timeline' || k === 'flow' || k === 'derivation') {
          const RailIcon = k === 'timeline' ? Clock : k === 'derivation' ? Sigma : Workflow;
          const defaultLabel =
            k === 'timeline' ? 'Timeline' : k === 'derivation' ? 'Step-by-Step Derivation' : 'Process Flow';
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className={`border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-3 sm:px-5 sm:py-4 ${boxEdge}`}>
                <BlockTopHeader
                  Icon={RailIcon}
                  title={block.sub || defaultLabel}
                  className="mb-3"
                />
                <ol className="relative space-y-3">
                  {(block.pairs || []).map((pair, i, arr) => (
                    <li key={i} className="relative flex items-start gap-2.5 sm:gap-3.5">
                      {i < arr.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute start-[11px] top-6 bottom-[-14px] w-px bg-[var(--mr-border)]"
                        />
                      )}
                      <span className="relative z-10 mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--mr-accent-border)] bg-[var(--mr-bg)] text-[11px] font-semibold tabular-nums text-[var(--mr-accent)]">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 pb-0.5">
                        <div className="text-[0.95em] font-semibold leading-[1.38] text-[var(--mr-fg)]">
                          {k === 'derivation' ? (
                            <RichTextMath text={pair.key.includes('$') ? pair.key : `$$${pair.key}$$`} />
                          ) : (
                            <RichTextMath text={pair.key} />
                          )}
                        </div>
                        {pair.value && (
                          <div className="mt-0.5 text-[0.9em] leading-[1.42] text-[var(--mr-muted)] sm:leading-[1.52]">
                            <RichTextMath text={pair.value} />
                          </div>
                        )}
                        {pair.meta && (
                          <p className="mt-0.5 text-xs text-[var(--mr-muted)]">
                            <RichTextMath text={pair.meta} />
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'dialogue') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <div className={prosePad}>
                <BlockTopHeader
                  Icon={MessageSquare}
                  title={block.sub || 'Dialogue'}
                  className="mb-2"
                />
              </div>
              <div className="space-y-2">
                {(block.pairs || []).map((line, i) => {
                  const isAlt = i % 2 === 1;
                  return (
                    <div
                      key={i}
                      className={`px-3 py-2.5 sm:px-4 sm:py-3 ${
                        isAlt
                          ? 'ms-3 rounded-none border-x-0 border-y border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] sm:ms-10 sm:rounded-[13px] sm:border'
                          : 'me-3 rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] sm:me-10 sm:rounded-[13px] sm:border'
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
                      <div className="text-[0.94em] leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]">
                        <RichTextMath text={line.value} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'quadrant') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={LayoutGrid} title={block.sub} />
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                {(block.pairs || []).map((q, i) => (
                  <div
                    key={i}
                    className={`border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2.5 sm:px-4 sm:py-3.5 ${boxEdge}`}
                  >
                    <p className="text-sm font-semibold leading-[1.35] text-[var(--mr-fg)]">
                      <RichTextMath text={q.key} />
                    </p>
                    <div className="mt-1 text-[0.9em] leading-[1.42] text-[var(--mr-muted)] sm:leading-[1.52]">
                      <RichTextMath text={q.value} />
                    </div>
                    {q.meta && (
                      <p className="mt-1.5 text-xs text-[var(--mr-accent)]">
                        <RichTextMath text={q.meta} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'stats') {
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={BarChart3} title={block.sub} />
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                {(block.pairs || []).map((st, i) => (
                  <div
                    key={i}
                    className={`border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2.5 sm:px-4 sm:py-3.5 ${boxEdge}`}
                  >
                    <p className="text-xs font-medium text-[var(--mr-muted)]">
                      <RichTextMath text={st.key} />
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--mr-fg)]">
                      <RichTextMath text={st.value} />
                    </p>
                    {st.meta && (
                      <p className="mt-0.5 text-xs text-[var(--mr-muted)]">
                        <RichTextMath text={st.meta} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'table') {
          const headers = block.headers || [];
          const rows = block.rows || [];
          return (
            <figure key={key} id={block.id} className="scroll-mt-28">
              <div className={`overflow-hidden border-[var(--mr-border)] bg-[var(--mr-bg)] ${boxEdge}`}>
                {block.sub && (
                  <div className="border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 sm:px-4 sm:py-2.5">
                    <BlockTopHeader Icon={Table2} title={block.sub} className="mb-0" />
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-start text-[0.9em] tabular-nums">
                    {headers.length > 0 && (
                      <thead className="sticky top-0 bg-[var(--mr-bg)]">
                        <tr className="border-b border-[var(--mr-border)]">
                          {headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-3 py-2 text-start font-mono text-xs font-semibold text-[var(--mr-accent)] sm:px-4 sm:py-2.5"
                            >
                              <RichTextMath text={h} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                    )}
                    <tbody className="divide-y divide-[var(--mr-border)]">
                      {rows.map((row, rIdx) => (
                        <tr key={rIdx} className="bg-[var(--mr-bg)]">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3 py-2 align-top leading-[1.4] text-[var(--mr-fg)] sm:px-4 sm:py-2.5 sm:leading-[1.52]"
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
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'flashcard') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <FlashcardBlock block={block} compact={compact} />
            </div>
          );
        }

        if (k === 'reveal') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <RevealBlock block={block} compact={compact} />
            </div>
          );
        }

        if (k === 'accordion') {
          return (
            <div key={key} id={block.id} className="scroll-mt-20">
              <AccordionBlock block={block} compact={compact} />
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
                sectionLabel={q.topic ? undefined : `Quick Check · ${q.id.toUpperCase()}`}
                selectedOption={mcqAnswers[q.id]}
                onSelect={(optIdx) => onMcqSelect?.(q.id, optIdx)}
                onRetry={() => onMcqRetry?.(q.id)}
                theme={theme}
                renderBlocks={renderNested}
                collapsible
              />
              {block.c && (
                <p className={`mt-1 text-xs text-[var(--mr-muted)] ${prosePad}`}>
                  <RichTextMath text={block.c} />
                </p>
              )}
            </div>
          );
        }

        if (k === 'svg' && block.t) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={Shapes} title={block.sub} className="mb-1.5" />
                </div>
              )}
              <SvgVisualBlock svg={block.t} theme={theme} title={block.sub || block.c} />
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'chart' && block.chart) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={BarChart3} title={block.sub} className="mb-1.5" />
                </div>
              )}
              <ChartVisualBlock spec={block.chart} title={block.sub} />
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'plot' && block.plot) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={TrendingUp} title={block.sub} className="mb-1.5" />
                </div>
              )}
              <PlotVisualBlock spec={block.plot} title={block.sub} />
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if (k === 'geo' && block.geo) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              {block.sub && (
                <div className={prosePad}>
                  <BlockTopHeader Icon={Compass} title={block.sub} className="mb-1.5" />
                </div>
              )}
              <GeoVisualBlock spec={block.geo} title={block.sub} />
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        if ((k === 'mermaid' || k === 'smiles' || k === 'abc') && block.t) {
          return (
            <figure key={key} id={block.id} className="scroll-mt-20">
              <NotationVisualBlock kind={k} source={block.t} title={block.sub} />
              <Caption text={block.c} padMobile={!compact} />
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
              <Caption text={block.c} padMobile={!compact} />
            </figure>
          );
        }

        return (
          <figure key={key} id={block.id} className="scroll-mt-20">
            <div className={`border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2.5 text-sm sm:px-5 sm:py-4 ${boxEdge}`}>
              <BlockTopHeader
                Icon={Box}
                title={block.sub || `Block (${block.k})`}
                rightSlot={<span className="font-mono text-[11px] text-[var(--mr-muted)]">{block.k}</span>}
                className="mb-1.5"
              />
              {block.t && (
                <RichTextMath text={block.t} paragraphs className="space-y-2 text-[var(--mr-fg)]" />
              )}
              {block.items && block.items.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 ps-5 leading-[1.44] text-[var(--mr-fg)] sm:leading-[1.54]">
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
                <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] p-3 font-mono text-xs text-[var(--mr-muted)]">
                  <code>{JSON.stringify(block.rawFallback, null, 2)}</code>
                </pre>
              )}
            </div>
            <Caption text={block.c} padMobile={!compact} />
          </figure>
        );
      })}
    </div>
  );
}
