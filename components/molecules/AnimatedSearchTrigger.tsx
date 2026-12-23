'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AnimatedSearchTriggerProps {
  href?: string;
  LinkComponent?: React.ElementType;
  prompts?: string[];
  className?: string;
}

const DEFAULT_PROMPTS = [
  'Search textbooks, chapters, or topics...',
  'Find editions by subject or author...',
  'Explore interactive chapters & mastery quizzes...',
  'Search across published catalog volumes...',
];

export function AnimatedSearchTrigger({
  href = '/search',
  LinkComponent = 'a',
  prompts = DEFAULT_PROMPTS,
  className,
}: AnimatedSearchTriggerProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % prompts.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [prompts.length]);

  return (
    <LinkComponent
      href={href}
      aria-label="Open textbook search"
      className={cn(
        'group flex min-h-11 w-full items-center gap-3 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] ps-3.5 pe-2.5 transition-colors hover:border-[var(--mr-accent-border)] hover:bg-[var(--mr-surface)]',
        className
      )}
    >
      <Search
        className="h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-colors group-hover:text-[var(--mr-accent)]"
        aria-hidden="true"
      />
      <div className="relative h-6 min-w-0 flex-1 overflow-hidden text-start">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={index}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex items-center truncate text-[var(--mr-text-sm)] font-normal text-[var(--mr-muted)]"
          >
            {prompts[index]}
          </motion.span>
        </AnimatePresence>
      </div>
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] transition-colors group-hover:border-[var(--mr-accent)] group-hover:bg-[var(--mr-accent)] group-hover:text-[var(--mr-accent-fg)]"
      >
        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
      </span>
    </LinkComponent>
  );
}
