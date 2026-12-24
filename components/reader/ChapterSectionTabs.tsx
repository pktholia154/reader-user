'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck } from 'lucide-react';

export interface ChapterSectionTabsProps {
  section1: React.ReactNode;
  section2: React.ReactNode;
  questionCount: number;
}

type ActiveSection = 's1' | 's2';

export function ChapterSectionTabs({
  section1,
  section2,
  questionCount,
}: ChapterSectionTabsProps) {
  const [active, setActive] = useState<ActiveSection>('s1');

  const selectSection = (next: ActiveSection, shouldScroll = true) => {
    setActive(next);
    window.dispatchEvent(new CustomEvent('mr:section-changed', { detail: { section: next } }));
    if (shouldScroll) {
      const topEl = document.getElementById('mr-chapter-tabs-anchor');
      if (topEl) {
        const y = topEl.getBoundingClientRect().top + window.scrollY - 98;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (window.location.hash === '#section-2-assessment') {
      const raf = requestAnimationFrame(() => selectSection('s2', false));
      return () => cancelAnimationFrame(raf);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const onSwitch = (e: Event) => {
      const detail = (e as CustomEvent<{ section?: ActiveSection }>).detail;
      if (detail?.section === 's1' || detail?.section === 's2') {
        selectSection(detail.section, true);
      }
    };
    window.addEventListener('mr:switch-section', onSwitch);
    return () => window.removeEventListener('mr:switch-section', onSwitch);
  }, []);

  if (questionCount === 0) {
    return <>{section1}</>;
  }

  return (
    <div id="mr-chapter-tabs-anchor" className="w-full">
      <div
        role="tablist"
        aria-label="Chapter sections"
        className="sticky top-[94px] z-20 -mx-0 mb-3 flex items-center gap-1 border-y border-[var(--mr-border)] bg-[var(--mr-bg)]/95 px-2 py-1.5 backdrop-blur-md sm:mb-5 sm:rounded-xl sm:border sm:px-2 md:top-[98px]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={active === 's1'}
          aria-controls="mr-section-1-panel"
          onClick={() => selectSection('s1', true)}
          className={`inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 ${
            active === 's1'
              ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
              : 'text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Section 1 · Lesson</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={active === 's2'}
          aria-controls="mr-section-2-panel"
          onClick={() => selectSection('s2', true)}
          className={`inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 ${
            active === 's2'
              ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
              : 'text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)] hover:text-[var(--mr-fg)]'
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Section 2 · Assessment{' '}
            <span className="font-mono tabular-nums opacity-90">({questionCount})</span>
          </span>
        </button>
      </div>

      {active === 's1' ? (
        <div id="mr-section-1-panel" role="tabpanel" aria-label="Section 1 Lesson">
          {section1}
        </div>
      ) : (
        <div id="mr-section-2-panel" role="tabpanel" aria-label="Section 2 Assessment">
          {section2}
        </div>
      )}
    </div>
  );
}
