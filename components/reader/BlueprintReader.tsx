'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileCode2,
  Layers,
  List,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  ScrollText,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  normalizeChapterPayload,
  type NormalizedChapter,
} from '@/lib/reader/normalizeChapter';
import {
  CANONICAL_V2_SAMPLE,
  RAW_PROMPT_MASTER_SAMPLE,
} from '@/lib/reader/samplePayloads';
import {
  headingAnchorId,
  themeTokensToCssVars,
  type ReaderTheme,
} from '@/lib/reader/themeAndSvg';
import { usePersistedAttempts } from '@/lib/reader/usePersistedAttempts';
import { MicroBlockRendererV2 } from './MicroBlockRendererV2';
import { McqCard } from './McqCard';
import { RichTextMath } from './RichTextMath';

type SectionFilter = 'all' | 's1' | 's2';

const MIN_RECOMMENDED_MCQS = 10;

function storageKeyForChapter(chapterId: string): string {
  return `mr:mcq_attempts:${chapterId}`;
}

export function BlueprintReader({
  initialPayload,
}: {
  initialPayload?: unknown;
}) {
  const [preset, setPreset] = useState<'canonical' | 'prompt-master' | 'custom'>('canonical');
  const [rawJsonText, setRawJsonText] = useState<string>(() =>
    JSON.stringify(initialPayload ?? CANONICAL_V2_SAMPLE, null, 2)
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [loaderOpen, setLoaderOpen] = useState(false);

  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [fontSize, setFontSize] = useState<number>(17);
  const [dirOverride, setDirOverride] = useState<'ltr' | 'rtl' | null>(null);
  const [sectionView, setSectionView] = useState<SectionFilter>('s1');
  const [tocOpen, setTocOpen] = useState(false);
  const [desktopTocOpen, setDesktopTocOpen] = useState(true);
  const [scrollPct, setScrollPct] = useState(0);
  const [quizViewMode, setQuizViewMode] = useState<'focus' | 'list'>('list');
  const [activeQIdx, setActiveQIdx] = useState(0);
  const [multiStatus, setMultiStatus] = useState<
    Record<string, { answered: boolean; correct: boolean }>
  >({});

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const rafId = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const chapter: NormalizedChapter = useMemo(() => {
    return normalizeChapterPayload(rawJsonText, 'blueprint-chapter');
  }, [rawJsonText]);

  const effectiveDir: 'ltr' | 'rtl' = dirOverride ?? chapter.dir;

  const {
    attempts,
    selectOption: handleSelectOption,
    retryQuestion: handleRetryQuestion,
    resetAll: handleResetQuiz,
  } = usePersistedAttempts(storageKeyForChapter(chapter.id));

  // Auto-generate Table of Contents from h2 and h3 headings
  const tocItems = useMemo(() => {
    const items: Array<{ id: string; text: string; level: 2 | 3 }> = [];
    chapter.blocks.forEach((b, idx) => {
      if (b.k === 'h2' || b.k === 'h3') {
        const text = (b.t || '').replace(/\$/g, '');
        const id = b.id || headingAnchorId(b.t || '', idx);
        items.push({ id, text, level: b.k === 'h2' ? 2 : 3 });
      }
    });
    return items;
  }, [chapter.blocks]);

  // Section 2 score calculation
  const scoreStats = useMemo(() => {
    const total = chapter.questions.length;
    let answered = 0;
    let correct = 0;
    for (const q of chapter.questions) {
      const isMulti = q.questionType === 'multi' || (q.ansIndices && q.ansIndices.length > 1);
      if (isMulti) {
        const st = multiStatus[q.id];
        if (st?.answered) {
          answered++;
          if (st.correct) correct++;
        }
        continue;
      }
      if (attempts[q.id] !== undefined) {
        answered++;
        if (attempts[q.id] === q.a) correct++;
      }
    }
    return { total, answered, correct };
  }, [chapter.questions, attempts, multiStatus]);

  const loadPreset = (target: 'canonical' | 'prompt-master') => {
    setPreset(target);
    setJsonError(null);
    setRawJsonText(
      JSON.stringify(
        target === 'canonical' ? CANONICAL_V2_SAMPLE : RAW_PROMPT_MASTER_SAMPLE,
        null,
        2
      )
    );
    setDirOverride(null);
    setSectionView('s1');
    setMultiStatus({});
  };

  const handleApplyJson = () => {
    try {
      JSON.parse(rawJsonText);
      setJsonError(null);
      setPreset('custom');
      setLoaderOpen(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON syntax');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      JSON.parse(text);
      setRawJsonText(text);
      setJsonError(null);
      setPreset('custom');
      setLoaderOpen(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Could not read valid JSON file');
    } finally {
      e.target.value = '';
    }
  };

  const themeVars = themeTokensToCssVars(theme) as React.CSSProperties;

  return (
    <div
      data-mr-theme={theme}
      dir={effectiveDir}
      style={{
        ...themeVars,
        backgroundColor: 'var(--mr-bg)',
        color: 'var(--mr-fg)',
      }}
      className="min-h-[calc(100svh-3.5rem)] transition-colors duration-200"
    >
      {/* Sticky Compact Reader Sub-Bar */}
      <div
        className="sticky top-12 z-30 border-b border-[var(--mr-border)] backdrop-blur-md md:top-[52px]"
        style={{ backgroundColor: 'color-mix(in srgb, var(--mr-bg) 94%, transparent)' }}
      >
        <div className="mx-auto flex max-w-[1152px] flex-wrap items-center justify-between gap-2 px-[var(--mr-space-page-x)] py-2">
          {/* Section Switcher */}
          <div
            role="group"
            aria-label="Section switcher"
            className="mr-no-scrollbar inline-flex items-center gap-0.5 overflow-x-auto rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] p-0.5 text-xs"
          >
            {(
              [
                { id: 's1', label: 'Section 1' },
                { id: 's2', label: `Section 2 (${chapter.questions.length})` },
              ] as Array<{ id: SectionFilter; label: string }>
            ).map((tab) => {
              const active = sectionView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionView(tab.id)}
                  aria-pressed={active}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                      : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Score · -|Aa|+ · Dir · Theme · JSON */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {/* Live Score Counter */}
            <span className="hidden items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2.5 py-1.5 font-mono text-[11px] font-medium tabular-nums text-[var(--mr-fg)] sm:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--mr-accent-2)]" aria-hidden="true" />
              {scoreStats.correct}/{scoreStats.answered} · {scoreStats.total}
            </span>

            {/* Compact - | Aa | + Font Size Control (-2px to +5px) */}
            <div className="inline-flex items-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)]">
              <button
                type="button"
                aria-label="Decrease font size"
                disabled={fontSize <= 15}
                onClick={() => setFontSize((s) => Math.max(15, s - 1))}
                className="px-2 py-1.5 text-[var(--mr-muted)] hover:text-[var(--mr-fg)] disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize(17)}
                title={`Reset font size (${fontSize}px)`}
                aria-label="Reset font size"
                className="border-x border-[var(--mr-border)] px-2 py-1.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--mr-fg)]"
              >
                {fontSize === 17 ? 'Aa' : fontSize > 17 ? `Aa+${fontSize - 17}` : `Aa${fontSize - 17}`}
              </button>
              <button
                type="button"
                aria-label="Increase font size"
                disabled={fontSize >= 22}
                onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                className="px-2 py-1.5 text-[var(--mr-muted)] hover:text-[var(--mr-fg)] disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* LTR / RTL toggle */}
            <button
              type="button"
              onClick={() => setDirOverride(effectiveDir === 'ltr' ? 'rtl' : 'ltr')}
              aria-label="Toggle reading direction"
              className="rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-[var(--mr-fg)] hover:bg-[var(--mr-surface-2)]"
            >
              {effectiveDir}
            </button>

            {/* Theme Switcher: Light / Sepia / Dark */}
            <div
              role="group"
              aria-label="Reading theme"
              className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label="Light theme"
                className={`rounded-md px-2 py-1 ${
                  theme === 'light'
                    ? 'bg-[var(--mr-surface-2)] text-[var(--mr-fg)]'
                    : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('sepia')}
                aria-pressed={theme === 'sepia'}
                aria-label="Sepia theme"
                className={`rounded-md px-2 py-1 font-medium ${
                  theme === 'sepia'
                    ? 'bg-[#e7dcc7] text-[#2c2418]'
                    : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label="Dark theme"
                className={`rounded-md px-2 py-1 ${
                  theme === 'dark'
                    ? 'bg-[#1E293B] text-[#F8FAFC]'
                    : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Load / Inspect JSON Button */}
            <button
              type="button"
              onClick={() => setLoaderOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2.5 py-1.5 font-semibold text-[var(--mr-fg)] hover:bg-[var(--mr-surface-2)]"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
              JSON
            </button>
          </div>
        </div>
        {/* 2px Scroll Progress Bar */}
        <div className="h-[2px] w-full bg-[var(--mr-surface-2)]">
          <div
            className="h-full bg-[var(--mr-accent)] transition-[width] duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </div>

      {/* Collapsible JSON Source / Diagnostics Drawer */}
      {loaderOpen && (
        <div className="border-b border-[var(--mr-border)] bg-[var(--mr-surface)]">
          <div className="mx-auto max-w-[1152px] px-[var(--mr-space-page-x)] py-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[var(--mr-fg)]">
                  Load or Inspect Chapter JSON
                </h2>
                <p className="mt-0.5 text-xs text-[var(--mr-muted)]">
                  Source shape: <span className="font-mono text-[var(--mr-fg)]">{chapter.diagnostics.sourceShape}</span>
                  {' · '}
                  {chapter.diagnostics.totalBlocks} blocks
                  {' · '}
                  {chapter.diagnostics.inlineMcqCount} inline MCQs
                  {' · '}
                  {chapter.diagnostics.totalQuestions} summative MCQs
                  {' · '}
                  {chapter.diagnostics.unknownBlockCount} unknown fallbacks
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => loadPreset('canonical')}
                  className={`rounded-lg border px-2.5 py-1.5 font-semibold ${
                    preset === 'canonical'
                      ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                      : 'border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-fg)]'
                  }`}
                >
                  Canonical v2 (All Kinds)
                </button>
                <button
                  type="button"
                  onClick={() => loadPreset('prompt-master')}
                  className={`rounded-lg border px-2.5 py-1.5 font-semibold ${
                    preset === 'prompt-master'
                      ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                      : 'border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-fg)]'
                  }`}
                >
                  Raw Prompt Master
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2.5 py-1.5 font-medium text-[var(--mr-fg)] hover:bg-[var(--mr-surface-2)]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload .json
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  aria-label="Close JSON drawer"
                  onClick={() => setLoaderOpen(false)}
                  className="rounded-lg p-1.5 text-[var(--mr-muted)] hover:bg-[var(--mr-surface-2)] hover:text-[var(--mr-fg)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <textarea
              value={rawJsonText}
              onChange={(e) => setRawJsonText(e.target.value)}
              spellCheck={false}
              rows={9}
              aria-label="Chapter JSON payload"
              className="w-full rounded-xl border border-[var(--mr-border)] bg-[var(--mr-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--mr-fg)] focus:border-[var(--mr-accent)] focus:outline-none"
            />
            {jsonError && (
              <p className="mt-2 text-xs font-medium text-[var(--mr-danger)]">
                Parse error: {jsonError}
              </p>
            )}
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={handleApplyJson}
                className="rounded-lg bg-[var(--mr-accent)] px-4 py-2 text-xs font-semibold text-[var(--mr-accent-fg)] transition-opacity hover:opacity-90"
              >
                Apply JSON Payload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Two-Column Reading Layout (2/3 Content + 1/3 Sticky Sidebar) */}
      <div className="mx-auto grid max-w-[1152px] gap-6 px-0 py-3 sm:gap-8 sm:px-[var(--mr-space-page-x)] sm:py-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] lg:gap-10 lg:py-8">
        <div className="min-w-0">
          {/* Mobile Collapsible "On This Page" Jump Menu */}
          <div className="mb-3 rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] sm:mb-5 sm:rounded-xl sm:border lg:hidden">
            <button
              type="button"
              onClick={() => setTocOpen((v) => !v)}
              aria-expanded={tocOpen}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-xs font-semibold text-[var(--mr-fg)] sm:px-4 sm:py-2.5"
            >
              <span className="inline-flex items-center gap-2">
                <List className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                On this page
                <span className="font-mono font-normal text-[var(--mr-muted)] tabular-nums">
                  ({tocItems.length + 1})
                </span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[var(--mr-muted)] transition-transform ${
                  tocOpen ? 'rotate-180 text-[var(--mr-accent)]' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {tocOpen && (
              <nav aria-label="Contents" className="border-t border-[var(--mr-border)] px-4 py-2.5">
                <ul className="space-y-1.5 text-xs">
                  {tocItems.map((item) => (
                    <li key={item.id} className={item.level === 3 ? 'ps-3' : ''}>
                      <a
                        href={`#${item.id}`}
                        onClick={() => {
                          if (sectionView === 's2') setSectionView('s1');
                          setTocOpen(false);
                        }}
                        className="block py-1 text-[var(--mr-fg)] hover:text-[var(--mr-accent)]"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                  <li className="border-t border-[var(--mr-border)] pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSectionView('s2');
                        setTocOpen(false);
                      }}
                      className="block w-full cursor-pointer py-1 text-start font-semibold text-[var(--mr-accent)]"
                    >
                      Section 2: Assessment ({chapter.questions.length})
                    </button>
                  </li>
                </ul>
              </nav>
            )}
          </div>

          {/* Reading Measure Column (max 72ch) */}
          <article
            className="mx-auto w-full max-w-[72ch] min-w-0 lg:mx-0"
            style={{ fontSize: `${fontSize}px` }}
          >
          {/* Chapter Header */}
          <header className="mb-5 border-b border-[var(--mr-border)] px-3 pb-4 sm:mb-8 sm:px-0 sm:pb-6">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[var(--mr-muted)]">
              <span className="font-semibold text-[var(--mr-accent)]">
                {chapter.subject || 'MicroBlock Chapter'}
              </span>
              {chapter.estReadMins && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{chapter.estReadMins} min read</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{chapter.blocks.length} blocks</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{chapter.questions.length} MCQs</span>
            </div>

            <h1 className="font-display text-[clamp(1.85rem,3.4vw,2.55rem)] font-bold leading-[1.18] tracking-tight text-[var(--mr-fg)] [text-wrap:balance]">
              <RichTextMath text={chapter.title} />
            </h1>

            {chapter.subtitle && (
              <p className="mt-2 text-[1.06em] leading-relaxed text-[var(--mr-muted)]">
                <RichTextMath text={chapter.subtitle} />
              </p>
            )}

            {chapter.author && (
              <p className="mt-3 text-xs font-medium text-[var(--mr-muted)]">
                By <span className="text-[var(--mr-fg)]">{chapter.author}</span>
              </p>
            )}

            {/* Quick Format Switcher right under header */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => loadPreset('canonical')}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                  preset === 'canonical'
                    ? 'border-[var(--mr-accent)] text-[var(--mr-accent)]'
                    : 'border-[var(--mr-border)] text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                Canonical v2 Sample
              </button>
              <button
                type="button"
                onClick={() => loadPreset('prompt-master')}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                  preset === 'prompt-master'
                    ? 'border-[var(--mr-accent)] text-[var(--mr-accent)]'
                    : 'border-[var(--mr-border)] text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                }`}
              >
                Raw Prompt Master Sample
              </button>
            </div>
          </header>

          {/* SECTION 1: Content Blocks */}
          {(sectionView === 'all' || sectionView === 's1') && (
            <section aria-label="Section 1 Content">
              <MicroBlockRendererV2
                blocks={chapter.blocks}
                theme={theme}
                mcqAnswers={attempts}
                onMcqSelect={handleSelectOption}
                onMcqRetry={handleRetryQuestion}
              />
            </section>
          )}

          {/* SECTION 2: Summative Assessment */}
          {(sectionView === 'all' || sectionView === 's2') && (() => {
            const qCount = chapter.questions.length;
            const safeQIdx = Math.min(activeQIdx, Math.max(0, qCount - 1));
            const quizPct = qCount > 0 ? Math.round((scoreStats.answered / qCount) * 100) : 0;
            const activeQ = chapter.questions[safeQIdx];
            return (
              <section
                id="summative-assessment"
                aria-labelledby="s2-heading"
                className={`${
                  sectionView === 'all'
                    ? 'mt-10 border-t border-[var(--mr-border)] pt-7 sm:mt-12 sm:pt-10'
                    : ''
                } scroll-mt-28`}
              >
                <div className="mb-3 flex flex-wrap items-end justify-between gap-3 px-3 sm:mb-4 sm:px-0">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                      Section 2 · Summative Assessment
                    </p>
                    <h2
                      id="s2-heading"
                      className="mt-1 font-display text-[var(--mr-text-xl)] font-bold leading-[1.28] tracking-tight text-[var(--mr-fg)]"
                    >
                      Mastery Check (<span className="font-mono tabular-nums">{qCount}</span>{' '}
                      {qCount === 1 ? 'Question' : 'Questions'})
                    </h2>
                  </div>
                </div>

                {/* Author Preview Warning if < 10 MCQs */}
                {qCount < MIN_RECOMMENDED_MCQS && (
                  <div
                    role="alert"
                    className="mb-4 rounded-none border-x-0 border-y px-3 py-2.5 text-xs leading-[1.42] sm:mb-5 sm:rounded-xl sm:border sm:px-4 sm:py-3"
                    style={{
                      backgroundColor:
                        theme === 'dark'
                          ? 'rgba(251, 191, 36, 0.08)'
                          : theme === 'sepia'
                            ? 'rgba(180, 83, 9, 0.06)'
                            : 'rgba(217, 119, 6, 0.06)',
                      borderColor:
                        theme === 'dark'
                          ? 'rgba(251, 191, 36, 0.3)'
                          : theme === 'sepia'
                            ? '#DFC79C'
                            : '#FDE68A',
                      color: theme === 'dark' ? '#FBBF24' : '#92400E',
                    }}
                  >
                    <AlertTriangle className="me-1.5 inline-block h-4 w-4 align-[-3px]" aria-hidden="true" />
                    <strong>Author preview notice:</strong> This chapter currently includes{' '}
                    {qCount} summative {qCount === 1 ? 'MCQ' : 'MCQs'}. Mega-Read v2 requires a
                    minimum of {MIN_RECOMMENDED_MCQS} MCQs for publication.
                  </div>
                )}

                {qCount === 0 ? (
                  <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] px-4 py-7 text-center text-sm text-[var(--mr-muted)] sm:rounded-xl sm:border sm:px-5 sm:py-8">
                    No summative questions found in this payload.
                  </div>
                ) : (
                  <>
                    {/* Sticky Question Palette Bar */}
                    <div className="sticky top-[94px] z-10 mb-3 border-y border-[var(--mr-border)] bg-[var(--mr-bg)]/95 p-2.5 backdrop-blur-md sm:mb-4 sm:rounded-xl sm:border sm:p-3.5 md:top-[98px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                          <span className="font-semibold text-[var(--mr-fg)]">
                            {scoreStats.answered}/{scoreStats.total} answered
                          </span>
                          {scoreStats.answered > 0 && (
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {scoreStats.correct} right
                            </span>
                          )}
                          <span className="text-[11px] font-semibold text-[var(--mr-accent)]">
                            {quizPct}%
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div
                            role="group"
                            aria-label="Quiz display mode"
                            className="inline-flex rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] p-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => setQuizViewMode('list')}
                              aria-pressed={quizViewMode === 'list'}
                              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                                quizViewMode === 'list'
                                  ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                                  : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                              }`}
                            >
                              <List className="h-3 w-3" aria-hidden="true" />
                              List
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuizViewMode('focus')}
                              aria-pressed={quizViewMode === 'focus'}
                              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                                quizViewMode === 'focus'
                                  ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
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
                              onClick={() => {
                                handleResetQuiz();
                                setMultiStatus({});
                                setActiveQIdx(0);
                              }}
                              aria-label="Reset quiz"
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2 text-[11px] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-2)]"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span className="hidden sm:inline">Reset</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--mr-surface-2)]">
                        <div
                          className="h-full rounded-full bg-[var(--mr-accent)] transition-[width] duration-200"
                          style={{ width: `${quizPct}%` }}
                        />
                      </div>

                      {/* Always-Visible Question Palette */}
                      <div className="mt-2 flex flex-wrap gap-1.5" role="navigation" aria-label="Jump to question">
                        {chapter.questions.map((q, idx) => {
                          const isMulti =
                            q.questionType === 'multi' || (q.ansIndices && q.ansIndices.length > 1);
                          const st = isMulti
                            ? multiStatus[q.id] ?? { answered: false, correct: false }
                            : {
                                answered: attempts[q.id] !== undefined,
                                correct: attempts[q.id] === q.a,
                              };
                          const isCurr = quizViewMode === 'focus' && idx === safeQIdx;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setActiveQIdx(idx);
                                if (quizViewMode === 'list') {
                                  document.getElementById(q.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }
                              }}
                              aria-current={isCurr ? 'step' : undefined}
                              className={`inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                                st.answered
                                  ? st.correct
                                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  : 'border-[var(--mr-border)] bg-[var(--mr-bg)] text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
                              } ${isCurr ? 'ring-2 ring-[var(--mr-accent)]' : ''}`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {quizViewMode === 'focus' && activeQ ? (
                      <div className="space-y-4">
                        <McqCard
                          key={activeQ.id}
                          question={activeQ}
                          index={safeQIdx}
                          selectedOption={attempts[activeQ.id]}
                          onSelect={(optIdx) => handleSelectOption(activeQ.id, optIdx)}
                          onRetry={() => handleRetryQuestion(activeQ.id)}
                          onMultiStatusChange={(st) =>
                            setMultiStatus((prev) => ({ ...prev, [activeQ.id]: st }))
                          }
                          theme={theme}
                          renderBlocks={(blocks) => (
                            <MicroBlockRendererV2 blocks={blocks} theme={theme} compact />
                          )}
                        />
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            disabled={safeQIdx === 0}
                            onClick={() => setActiveQIdx((i) => Math.max(0, i - 1))}
                            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-3 text-xs font-semibold text-[var(--mr-fg)] disabled:opacity-40"
                          >
                            <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                            Previous
                          </button>
                          <span className="font-mono text-xs tabular-nums text-[var(--mr-muted)]">
                            {safeQIdx + 1} / {qCount}
                          </span>
                          <button
                            type="button"
                            disabled={safeQIdx >= qCount - 1}
                            onClick={() => setActiveQIdx((i) => Math.min(qCount - 1, i + 1))}
                            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-3 text-xs font-semibold text-[var(--mr-fg)] disabled:opacity-40"
                          >
                            Next
                            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5 sm:space-y-3">
                        {chapter.questions.map((q, qIdx) => (
                          <McqCard
                            key={q.id}
                            question={q}
                            index={qIdx}
                            selectedOption={attempts[q.id]}
                            onSelect={(optIdx) => handleSelectOption(q.id, optIdx)}
                            onRetry={() => handleRetryQuestion(q.id)}
                            onMultiStatusChange={(st) =>
                              setMultiStatus((prev) => ({ ...prev, [q.id]: st }))
                            }
                            theme={theme}
                            renderBlocks={(blocks) => (
                              <MicroBlockRendererV2 blocks={blocks} theme={theme} compact />
                            )}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            );
          })()}
        </article>
        </div>

        {/* Desktop Auto-TOC Sidebar (1/3 width) */}
        <aside
          aria-label="Table of contents"
          className="hidden lg:block"
        >
          <div className="sticky top-[112px] space-y-4">
            <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)]">
              <button
                type="button"
                onClick={() => setDesktopTocOpen((v) => !v)}
                aria-expanded={desktopTocOpen}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-start text-xs font-semibold text-[var(--mr-fg)] hover:bg-[var(--mr-surface-2)]/50"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                  On This Page
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-normal text-[var(--mr-muted)] tabular-nums">
                  {scrollPct}%
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      desktopTocOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>
              {desktopTocOpen && (
                <nav aria-label="Chapter sections" className="border-t border-[var(--mr-border)] px-4 py-3">
                  <ul className="space-y-1.5 text-xs leading-snug">
                    {tocItems.map((item) => (
                      <li key={item.id} className={item.level === 3 ? 'ps-3' : ''}>
                        <a
                          href={`#${item.id}`}
                          onClick={() => {
                            if (sectionView === 's2') setSectionView('s1');
                          }}
                          className="block rounded-md px-1.5 py-1 text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-2)]/60 hover:text-[var(--mr-fg)]"
                        >
                          {item.text}
                        </a>
                      </li>
                    ))}
                    <li className="border-t border-[var(--mr-border)] pt-1.5">
                      <button
                        type="button"
                        onClick={() => setSectionView('s2')}
                        className="block w-full cursor-pointer rounded-md px-1.5 py-1 text-start font-semibold text-[var(--mr-accent)] hover:underline"
                      >
                        Assessment (<span className="font-mono tabular-nums">{scoreStats.correct}/{scoreStats.total}</span>)
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </div>

            <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4 text-xs text-[var(--mr-muted)]">
              <p className="font-semibold text-[var(--mr-fg)]">Parser Diagnostics</p>
              <dl className="mt-2.5 space-y-1.5 font-mono text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <dt className="font-sans text-xs">Shape</dt>
                  <dd className="text-[var(--mr-fg)]">{chapter.diagnostics.sourceShape}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-xs">Blocks</dt>
                  <dd className="text-[var(--mr-fg)]">{chapter.diagnostics.totalBlocks}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-xs">Inline MCQs</dt>
                  <dd className="text-[var(--mr-fg)]">{chapter.diagnostics.inlineMcqCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-xs">Summative</dt>
                  <dd className="text-[var(--mr-fg)]">{chapter.diagnostics.totalQuestions}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="font-sans text-xs">Fallbacks</dt>
                  <dd className="text-[var(--mr-fg)]">{chapter.diagnostics.unknownBlockCount}</dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
