import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CarouselControlsProps {
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
  label: string;
  className?: string;
}

/**
 * WCAG 2.2 SC 2.5.7 — Single-tap button alternatives for horizontal swipe carousels.
 */
export function CarouselControls({
  onPrev,
  onNext,
  canPrev,
  canNext,
  label,
  className,
}: CarouselControlsProps) {
  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <button
        type="button"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label={`Scroll ${label} backward`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)] disabled:opacity-35"
      >
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        aria-label={`Scroll ${label} forward`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface)] text-[var(--mr-fg-secondary)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)] disabled:opacity-35"
      >
        <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
