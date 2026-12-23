import React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'tonal' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_MAP: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)] hover:bg-[var(--mr-accent-hover)]',
  tonal:
    'border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]',
  ghost: 'bg-transparent text-[var(--mr-fg)] hover:bg-[var(--mr-surface-subtle)]',
  danger: 'bg-[var(--mr-danger)] text-white hover:opacity-90',
};

const SIZE_MAP: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-[var(--mr-text-xs)]',
  md: 'min-h-10 px-4 text-[var(--mr-text-sm)]',
  lg: 'min-h-11 px-5 text-[var(--mr-text-sm)]',
  icon: 'h-9 w-9 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors whitespace-nowrap disabled:opacity-45',
        VARIANT_MAP[variant],
        SIZE_MAP[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
