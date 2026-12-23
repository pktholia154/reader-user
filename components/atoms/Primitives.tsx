import React from 'react';
import { cn } from '@/lib/utils';

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-0 border-t border-[var(--mr-hairline)]', className)} />;
}

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, max = 100, label, className }: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn(
        'h-1.5 w-full overflow-hidden rounded-full bg-[var(--mr-surface-hover)]',
        className
      )}
    >
      <div
        className="h-full rounded-full bg-[var(--mr-accent)] transition-[width] duration-300 ease-[var(--mr-ease)]"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
