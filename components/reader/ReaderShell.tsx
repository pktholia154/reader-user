'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  Minus,
  NotebookPen,
  Plus,
  Send,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { FontChoice, PublicBookDto, PublicChapterDto, ThemeMode } from '@/lib/contract/types';
import { useReader } from '@/components/providers/ReaderProvider';

interface HeadingAnchor {
  id: string;
  text: string;
}

export interface ReaderShellProps {
  book: PublicBookDto;
  chapter: PublicChapterDto;
  chapters: PublicChapterDto[];
  headings: HeadingAnchor[];
  prevChapter: PublicChapterDto | null;
  nextChapter: PublicChapterDto | null;
  children: React.ReactNode;
}

const DEFAULT_FONT_SIZE = 17;
const MIN_FONT_SIZE = 15; // -2px
const MAX_FONT_SIZE = 22; // +5px

export function ReaderShell({
  book,
  chapter,
  chapters,
  headings,
  prevChapter,
  nextChapter,
  children,
}: ReaderShellProps) {
  const {
    profile,
    theme,
    setTheme,
    setFontPref,
    setFontScale,
    setMeasureCh,
    toggleBookmark,
    isBookmarked,
    addAnnotation,
    recordChapterComplete,
  } = useReader();

  const [scrollPct, setScrollPct] = useState(0);
  const [zenMode, setZenMode] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [typoOpen, setTypoOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [helperOpen, setHelperOpen] = useState(false);
  const [mobileJumpOpen, setMobileJumpOpen] = useState(false);
  const [desktopTocOpen, setDesktopTocOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<'lesson' | 'exam'>('lesson');
  const [chapterDoneXp, setChapterDoneXp] = useState<number | null>(null);

  const [quoteText, setQuoteText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const [helperQuestion, setHelperQuestion] = useState('');
  const [helperAnswer, setHelperAnswer] = useState<string | null>(null);
  const [helperError, setHelperError] = useState<string | null>(null);
  const [helperLoading, setHelperLoading] = useState(false);

  const bookmarked = isBookmarked(book.slug, chapter.fullSlug);
  const alreadyCompleted = Boolean(
    profile.chaptersCompleted[`${book.id}_${chapter.paddedNum}`]?.section1Completed
  );
  const isCompleted = alreadyCompleted || chapterDoneXp !== null;

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
      setScrollPct(pct);
    };
    const onSectionChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ section?: 's1' | 's2' }>).detail;
      if (detail?.section === 's1') setActiveTab('lesson');
      if (detail?.section === 's2') setActiveTab('exam');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mr:section-changed', onSectionChanged);
    const rafId = requestAnimationFrame(onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mr:section-changed', onSectionChanged);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZenMode(false);
        setTocOpen(false);
        setTypoOpen(false);
        setNoteOpen(false);
        setHelperOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleBookmarkChapter = async () => {
    await toggleBookmark({
      type: 'chapter',
      bookId: book.id,
      bookSlug: book.slug,
      bookTitle: book.title,
      chapterSlug: chapter.fullSlug,
      chapterTitle: chapter.title,
      folder: book.categoryName,
      title: `${book.title} — Ch ${chapter.chapterNumber}: ${chapter.title}`,
    });
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    await addAnnotation({
      bookId: book.id,
      bookSlug: book.slug,
      bookTitle: book.title,
      chapterSlug: chapter.fullSlug,
      chapterTitle: chapter.title,
      blockIndex: 0,
      quoteText: quoteText.trim() || chapter.title,
      noteMarkdown: noteText.trim(),
      colorToken: 'accent',
    });
    setQuoteText('');
    setNoteText('');
    setNoteSaved(true);
    setTimeout(() => {
      setNoteSaved(false);
      setNoteOpen(false);
    }, 900);
  };

  const handleCompleteSection1 = async () => {
    const xp = await recordChapterComplete({
      bookId: book.id,
      bookSlug: book.slug,
      paddedNum: chapter.paddedNum,
      chapterSlug: chapter.fullSlug,
      language: book.language,
      readSeconds: Math.max(120, chapter.estReadMins * 45),
    });
    setChapterDoneXp(xp);
  };

  const handleAskHelper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!helperQuestion.trim()) return;
    setHelperLoading(true);
    setHelperError(null);
    try {
      const res = await fetch('/api/v1/study-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: book.title,
          chapterTitle: chapter.title,
          chapterSummary: chapter.summary,
          question: helperQuestion.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reach study helper.');
      setHelperAnswer(data.answer);
    } catch (err) {
      setHelperError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setHelperLoading(false);
    }
  };

  const fontDelta = Math.round(profile.fontScale - DEFAULT_FONT_SIZE);
  const fontDeltaLabel = fontDelta === 0 ? 'Aa' : fontDelta > 0 ? `Aa+${fontDelta}` : `Aa${fontDelta}`;

  const fontClass =
    profile.fontPref === 'dyslexic'
      ? 'mr-reader-font-dyslexic'
      : profile.fontPref === 'serif'
        ? 'mr-reader-font-serif'
        : 'mr-reader-font-sans';

  return (
    <div dir={book.dir} className="relative min-h-[100svh] pb-24">
      {/* Sticky Sub-Bar beneath Main Header */}
      <div
        data-nosnippet
        className={`mr-chrome-noselect sticky top-12 z-30 border-b border-[var(--mr-border)] bg-[var(--mr-bg)]/95 backdrop-blur-md transition-opacity duration-200 md:top-[52px] ${
          zenMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <div className="mx-auto flex h-11 max-w-[1152px] items-center justify-between gap-3 px-[var(--mr-space-page-x)]">
          {/* Horizontally Scrollable View / Jump Tabs */}
          <div className="mr-no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
            <Link
              href={`/books/${book.slug}`}
              className="hidden max-w-[180px] shrink-0 truncate rounded-lg px-2 py-1 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-accent)] md:inline-block"
            >
              {book.title}
            </Link>
            <span className="hidden text-[var(--mr-border)] md:inline" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveTab('lesson');
                window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's1' } }));
              }}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                activeTab === 'lesson'
                  ? 'bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                  : 'text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
              }`}
            >
              Ch <span className="font-mono tabular-nums">{chapter.paddedNum}</span> · Reading
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('exam');
                window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's2' } }));
              }}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[var(--mr-text-xs)] font-semibold transition-colors ${
                activeTab === 'exam'
                  ? 'bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                  : 'text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
              }`}
            >
              Mastery Exam
            </button>
            <button
              type="button"
              onClick={() => {
                setNoteOpen((v) => !v);
                setTocOpen(false);
                setTypoOpen(false);
              }}
              className="hidden shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[var(--mr-text-xs)] font-medium text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)] sm:inline-flex"
            >
              Notes
            </button>
          </div>

          {/* Compact - | Aa | + Font Control + Save / Complete / Focus */}
          <div className="flex shrink-0 items-center gap-1.5">
            {/* Compact - | Aa | + Text Scaling (-2px to +5px) */}
            <div
              role="group"
              aria-label="Text size"
              className="inline-flex h-8 items-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)]"
            >
              <button
                type="button"
                onClick={() => setFontScale(Math.max(MIN_FONT_SIZE, profile.fontScale - 1))}
                disabled={profile.fontScale <= MIN_FONT_SIZE}
                aria-label="Decrease text size"
                className="inline-flex h-full w-7 items-center justify-center rounded-s-lg text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)] disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setFontScale(DEFAULT_FONT_SIZE)}
                title={`Reset text size (${profile.fontScale}px)`}
                aria-label={`Reset text size, currently ${profile.fontScale} pixels`}
                className="h-full border-x border-[var(--mr-border)] px-2 font-mono text-[11px] font-semibold tabular-nums text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)]"
              >
                {fontDeltaLabel}
              </button>
              <button
                type="button"
                onClick={() => setFontScale(Math.min(MAX_FONT_SIZE, profile.fontScale + 1))}
                disabled={profile.fontScale >= MAX_FONT_SIZE}
                aria-label="Increase text size"
                className="inline-flex h-full w-7 items-center justify-center rounded-e-lg text-[var(--mr-muted)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)] disabled:opacity-35"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Save / Bookmark */}
            <button
              type="button"
              onClick={handleBookmarkChapter}
              aria-label={bookmarked ? 'Remove bookmark' : 'Save chapter'}
              aria-pressed={bookmarked}
              title={bookmarked ? 'Saved' : 'Save chapter'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                bookmarked
                  ? 'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                  : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>

            {/* Mark Complete */}
            <button
              type="button"
              onClick={handleCompleteSection1}
              aria-label={isCompleted ? 'Section completed' : 'Mark chapter reading complete'}
              aria-pressed={isCompleted}
              title={isCompleted ? 'Completed' : 'Mark reading complete'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                isCompleted
                  ? 'border-[var(--mr-success)]/40 bg-[var(--mr-success-soft)] text-[var(--mr-success)]'
                  : 'border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {/* Focus Mode */}
            <button
              type="button"
              onClick={() => setZenMode(true)}
              aria-label="Enter focus mode"
              title="Focus mode"
              className="hidden h-8 items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-2.5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)] sm:inline-flex"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[var(--mr-muted)]" aria-hidden="true" />
              <span className="hidden md:inline">Focus</span>
            </button>
          </div>
        </div>

        {/* Thin 2px Scroll Progress Bar at Bottom Edge */}
        <div className="h-[2px] w-full bg-[var(--mr-surface-subtle)]">
          <div
            className="h-full bg-[var(--mr-accent)] transition-[width] duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </div>

      {zenMode && (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          aria-label="Exit focus mode"
          className="fixed end-4 top-16 z-50 inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] px-3.5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] shadow-md"
        >
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          Exit Focus
        </button>
      )}

      {/* Main Two-Column Desktop Split (2/3 Content + 1/3 Sticky Sidebar) */}
      <div className="mx-auto max-w-[1152px] px-0 pt-3 sm:px-[var(--mr-space-page-x)] sm:pt-6 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] lg:gap-10 lg:pt-8">
        <div className="min-w-0">
          {/* Mobile Collapsible "On This Page" Jump Menu */}
          {!zenMode && (
            <div className="mb-3 rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] sm:mb-5 sm:rounded-xl sm:border lg:hidden">
              <button
                type="button"
                onClick={() => setMobileJumpOpen((v) => !v)}
                aria-expanded={mobileJumpOpen}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] sm:px-4 sm:py-2.5"
              >
                <span className="inline-flex items-center gap-2">
                  <List className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                  <span>On this page</span>
                  <span className="font-mono font-normal text-[var(--mr-muted)] tabular-nums">
                    ({headings.length + 1})
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[var(--mr-muted)] transition-transform ${
                    mobileJumpOpen ? 'rotate-180 text-[var(--mr-accent)]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {mobileJumpOpen && (
                <nav
                  aria-label="Chapter sections"
                  className="border-t border-[var(--mr-border)] px-3 py-2 sm:px-4 sm:py-2.5"
                >
                  <ul className="space-y-1.5 text-[var(--mr-text-xs)]">
                    {headings.map((h) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          onClick={() => {
                            if (activeTab === 'exam') {
                              window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's1' } }));
                            }
                            setMobileJumpOpen(false);
                          }}
                          className="block rounded-md py-1 text-[var(--mr-fg-secondary)] hover:text-[var(--mr-accent)]"
                        >
                          {h.text}
                        </a>
                      </li>
                    ))}
                    <li className="border-t border-[var(--mr-hairline)] pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's2' } }));
                          setMobileJumpOpen(false);
                        }}
                        className="block w-full cursor-pointer py-1 text-start font-semibold text-[var(--mr-accent)]"
                      >
                        Mastery Exam →
                      </button>
                    </li>
                  </ul>
                </nav>
              )}
            </div>
          )}

          <article
            className={`mr-reader-prose mx-auto w-full lg:mx-0 ${fontClass}`}
            style={
              {
                '--mr-reader-scale': `${profile.fontScale}px`,
                '--mr-reader-measure': `${Math.min(74, profile.measureCh)}ch`,
              } as React.CSSProperties
            }
          >
            {children}

            {/* Highlighted "Next Step" Accent Card */}
            <div className="mt-8 rounded-none border-x-0 border-y border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] p-3.5 text-start sm:mt-10 sm:rounded-xl sm:border sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mr-accent)]">
                    Next Step · Section 1 Checkpoint
                  </p>
                  <p className="font-display mt-1 text-[var(--mr-text-card)] font-semibold leading-[1.3] text-[var(--mr-fg)]">
                    {isCompleted
                      ? 'Reading verified — ready for mastery practice'
                      : 'Complete this reading to earn +50 Academic XP'}
                  </p>
                  <p className="mt-1 text-[var(--mr-text-xs)] leading-[1.4] text-[var(--mr-fg-secondary)]">
                    {nextChapter
                      ? `Up next: Chapter ${nextChapter.paddedNum} — ${nextChapter.title}`
                      : 'Test your retention in the Mastery Exam above or review saved notes.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCompleteSection1}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mr-success)] px-4 text-[var(--mr-text-xs)] font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {chapterDoneXp !== null
                      ? `Done (+${chapterDoneXp} XP)`
                      : alreadyCompleted
                        ? 'Log Review (+10 XP)'
                        : 'Mark Complete (+50 XP)'}
                  </button>
                  {nextChapter && (
                    <Link
                      href={nextChapter.canonicalPath}
                      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
                    >
                      Continue
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Previous / Next Chapter Cards */}
            <nav
              aria-label="Chapter pagination"
              className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-2 sm:gap-3"
            >
              {prevChapter ? (
                <Link
                  href={prevChapter.canonicalPath}
                  className="group flex flex-col rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-3.5 text-start transition-colors hover:border-[var(--mr-accent-border)] sm:rounded-xl sm:border sm:p-4"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--mr-muted)]">
                    <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    PREVIOUS · CH {prevChapter.paddedNum}
                  </span>
                  <span className="font-display mt-1 text-[var(--mr-text-sm)] font-semibold leading-[1.35] text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                    {prevChapter.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextChapter && (
                <Link
                  href={nextChapter.canonicalPath}
                  className="group flex flex-col items-end rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-3.5 text-end transition-colors hover:border-[var(--mr-accent-border)] sm:rounded-xl sm:border sm:p-4"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--mr-muted)]">
                    NEXT · CH {nextChapter.paddedNum}
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                  <span className="font-display mt-1 text-[var(--mr-text-sm)] font-semibold leading-[1.35] text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                    {nextChapter.title}
                  </span>
                </Link>
              )}
            </nav>
          </article>
        </div>

        {/* Desktop Sticky Right Sidebar (1/3 width) */}
        {!zenMode && (
          <aside data-nosnippet aria-label="Chapter outline and related chapters" className="hidden lg:block">
            <div className="sticky top-[112px] space-y-4 text-start">
              {/* Collapsible "On This Page" Jump Menu Card */}
              <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)]">
                <button
                  type="button"
                  onClick={() => setDesktopTocOpen((v) => !v)}
                  aria-expanded={desktopTocOpen}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-start text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)]"
                >
                  <span className="inline-flex items-center gap-2">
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
                  <nav
                    aria-label="On this page"
                    className="border-t border-[var(--mr-border)] px-4 py-3"
                  >
                    <ul className="space-y-1.5 text-[var(--mr-text-xs)]">
                      {headings.map((h) => (
                        <li key={h.id}>
                          <a
                            href={`#${h.id}`}
                            onClick={() => {
                              if (activeTab === 'exam') {
                                window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's1' } }));
                              }
                            }}
                            className="block rounded-md px-1.5 py-1 leading-snug text-[var(--mr-fg-secondary)] transition-colors hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]"
                          >
                            {h.text}
                          </a>
                        </li>
                      ))}
                      <li className="border-t border-[var(--mr-hairline)] pt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            window.dispatchEvent(new CustomEvent('mr:switch-section', { detail: { section: 's2' } }));
                          }}
                          className="block w-full cursor-pointer rounded-md px-1.5 py-1 text-start font-semibold text-[var(--mr-accent)] transition-colors hover:bg-[var(--mr-accent-soft)]"
                        >
                          Mastery Exam
                        </button>
                      </li>
                    </ul>
                  </nav>
                )}
              </div>

              {/* Related Chapters in This Edition */}
              {chapters.length > 1 && (
                <div className="overflow-hidden rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--mr-border)] px-4 py-2.5">
                    <p className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)]">
                      Chapters
                    </p>
                    <span className="font-mono text-[11px] text-[var(--mr-muted)] tabular-nums">
                      {chapters.length}
                    </span>
                  </div>
                  <ul className="max-h-60 divide-y divide-[var(--mr-hairline)] overflow-y-auto">
                    {chapters.map((c) => {
                      const active = c.paddedNum === chapter.paddedNum;
                      return (
                        <li key={c.id}>
                          <Link
                            href={c.canonicalPath}
                            className={`flex items-baseline justify-between gap-2 px-4 py-2 text-[var(--mr-text-xs)] transition-colors ${
                              active
                                ? 'bg-[var(--mr-accent-soft)] font-semibold text-[var(--mr-accent)]'
                                : 'text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
                            }`}
                          >
                            <span className="truncate">
                              <span className="me-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                                {c.paddedNum}
                              </span>
                              {c.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--mr-muted)] tabular-nums">
                              {c.estReadMins}m
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Concept Tutor Trigger */}
              <button
                type="button"
                onClick={() => setHelperOpen(true)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:border-[var(--mr-accent-border)] hover:bg-[var(--mr-surface-subtle)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--mr-accent)]" aria-hidden="true" />
                Concept Tutor
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Reader Dock */}
      {!zenMode && (
        <div
          data-nosnippet
          className="mr-chrome-noselect fixed inset-x-0 bottom-0 z-40 border-t border-[var(--mr-border)] bg-[var(--mr-bg)]/94 backdrop-blur-md"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="mx-auto flex h-13 max-w-3xl items-center justify-around px-2">
            <button
              type="button"
              onClick={() => {
                setTocOpen((v) => !v);
                setTypoOpen(false);
                setNoteOpen(false);
              }}
              aria-label="Open chapters"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)]"
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Chapters</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTypoOpen((v) => !v);
                setTocOpen(false);
                setNoteOpen(false);
              }}
              aria-label="Reading display settings"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Display</span>
            </button>

            <button
              type="button"
              onClick={handleBookmarkChapter}
              aria-label={bookmarked ? 'Remove chapter bookmark' : 'Bookmark chapter'}
              aria-pressed={bookmarked}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold transition-colors hover:bg-[var(--mr-surface-subtle)] ${
                bookmarked ? 'text-[var(--mr-accent)]' : 'text-[var(--mr-fg)]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{bookmarked ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNoteOpen((v) => !v);
                setTocOpen(false);
                setTypoOpen(false);
              }}
              aria-label="Add study note"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-subtle)]"
            >
              <NotebookPen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Note</span>
            </button>

            <a
              href="#section-2-assessment"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] transition-colors hover:bg-[var(--mr-accent-soft)]"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Exam</span>
            </a>
          </div>
        </div>
      )}

      {/* TOC Sheet */}
      {tocOpen && (
        <div
          data-nosnippet
          role="dialog"
          aria-label="Table of Contents"
          className="fixed inset-x-4 bottom-16 z-50 mx-auto max-w-lg rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] p-5 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--mr-border)] pb-3">
            <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
              Chapters
            </h3>
            <button
              type="button"
              onClick={() => setTocOpen(false)}
              aria-label="Close chapters"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--mr-surface-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto">
            {chapters.map((c) => {
              const active = c.paddedNum === chapter.paddedNum;
              return (
                <li key={c.id}>
                  <Link
                    href={c.canonicalPath}
                    onClick={() => setTocOpen(false)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-[var(--mr-text-sm)] transition-colors ${
                      active
                        ? 'bg-[var(--mr-accent-soft)] font-semibold text-[var(--mr-accent)]'
                        : 'text-[var(--mr-fg)] hover:bg-[var(--mr-surface-subtle)]'
                    }`}
                  >
                    <span className="truncate">
                      <span className="me-2 font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
                        {c.paddedNum}
                      </span>
                      {c.title}
                    </span>
                    <span className="shrink-0 font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
                      {c.estReadMins}m
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Display Sheet */}
      {typoOpen && (
        <div
          data-nosnippet
          role="dialog"
          aria-label="Display settings"
          className="fixed inset-x-4 bottom-16 z-50 mx-auto max-w-lg rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] p-5 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--mr-border)] pb-3">
            <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
              Display Settings
            </h3>
            <button
              type="button"
              onClick={() => setTypoOpen(false)}
              aria-label="Close display settings"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--mr-surface-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4 text-[var(--mr-text-xs)]">
            <div>
              <p className="mb-2 font-semibold text-[var(--mr-muted)]">Theme</p>
              <div className="grid grid-cols-3 gap-2">
                {(['light', 'sepia', 'dark'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    aria-pressed={theme === t}
                    className={`min-h-9 rounded-lg border font-semibold capitalize transition-colors ${
                      theme === t
                        ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                        : 'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 font-semibold text-[var(--mr-muted)]">Spacing Preset</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'sans', label: 'Standard' },
                    { id: 'serif', label: 'Compact' },
                    { id: 'dyslexic', label: 'Wide' },
                  ] as Array<{ id: FontChoice; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFontPref(f.id)}
                    aria-pressed={profile.fontPref === f.id}
                    className={`min-h-9 rounded-lg border px-2 font-semibold transition-colors ${
                      profile.fontPref === f.id
                        ? 'border-[var(--mr-accent-border)] bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                        : 'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="font-semibold text-[var(--mr-muted)]">
                  Size:{' '}
                  <span className="font-mono text-[var(--mr-fg)] tabular-nums">
                    {profile.fontScale}px
                  </span>
                </span>
                <input
                  type="range"
                  min={MIN_FONT_SIZE}
                  max={MAX_FONT_SIZE}
                  value={profile.fontScale}
                  onChange={(e) => setFontScale(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--mr-accent)]"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-[var(--mr-muted)]">
                  Measure:{' '}
                  <span className="font-mono text-[var(--mr-fg)] tabular-nums">
                    {Math.min(74, profile.measureCh)}ch
                  </span>
                </span>
                <input
                  type="range"
                  min={56}
                  max={74}
                  value={Math.min(74, profile.measureCh)}
                  onChange={(e) => setMeasureCh(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--mr-accent)]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Note Sheet */}
      {noteOpen && (
        <div
          data-nosnippet
          role="dialog"
          aria-label="Add study note"
          className="fixed inset-x-4 bottom-16 z-50 mx-auto max-w-lg rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] p-5 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--mr-border)] pb-3">
            <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
              Add Study Note
            </h3>
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              aria-label="Close note sheet"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--mr-surface-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form onSubmit={handleSaveNote} className="mt-4 space-y-3 text-start">
            <div>
              <label htmlFor="quote-excerpt" className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
                Excerpt (optional)
              </label>
              <input
                id="quote-excerpt"
                type="text"
                maxLength={600}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Theorem or formula reference"
                className="mt-1 w-full rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-2 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:border-[var(--mr-accent)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="margin-note-body" className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
                Note
              </label>
              <textarea
                id="margin-note-body"
                rows={3}
                required
                maxLength={4000}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Key insight or exam reminder..."
                className="mt-1 w-full rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-2 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:border-[var(--mr-accent)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-success)]">
                {noteSaved ? 'Saved to Notes' : ''}
              </span>
              <button
                type="submit"
                className="inline-flex min-h-9 items-center rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Concept Tutor Sheet */}
      {helperOpen && (
        <div
          data-nosnippet
          role="dialog"
          aria-label="Concept Tutor"
          className="fixed inset-x-4 bottom-16 z-50 mx-auto max-w-lg rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] p-5 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--mr-border)] pb-3">
            <h3 className="font-display text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
              Concept Tutor · <span className="font-mono">Ch {chapter.paddedNum}</span>
            </h3>
            <button
              type="button"
              onClick={() => setHelperOpen(false)}
              aria-label="Close Concept Tutor"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--mr-surface-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-start text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
            Ask for a derivation walkthrough or concept clarification for this chapter.
          </p>
          <form onSubmit={handleAskHelper} className="mt-3 flex gap-2">
            <input
              type="text"
              value={helperQuestion}
              onChange={(e) => setHelperQuestion(e.target.value)}
              placeholder="Ask about a theorem or equation..."
              className="flex-1 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-3.5 py-2 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:border-[var(--mr-accent)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={helperLoading || !helperQuestion.trim()}
              aria-label="Send question"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Ask
            </button>
          </form>
          {helperLoading && (
            <p className="mt-3 text-start text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              Working through derivation...
            </p>
          )}
          {helperError && (
            <p className="mt-3 text-start text-[var(--mr-text-xs)] text-[var(--mr-danger)]">
              {helperError}
            </p>
          )}
          {helperAnswer && (
            <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-3.5 text-start text-[var(--mr-text-sm)] leading-relaxed whitespace-pre-wrap text-[var(--mr-fg)]">
              {helperAnswer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
