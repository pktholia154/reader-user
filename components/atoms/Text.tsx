import React from 'react';
import { cn } from '@/lib/utils';

type TextTag = 'p' | 'span' | 'div' | 'small';
type TextSize = 'xs' | 'sm' | 'base' | 'lg';
type TextTone = 'default' | 'secondary' | 'muted' | 'accent' | 'success' | 'danger';
type TextWeight = 'normal' | 'medium' | 'semibold' | 'bold';

export interface TextProps extends React.HTMLAttributes<HTMLElement> {
  as?: TextTag;
  size?: TextSize;
  tone?: TextTone;
  weight?: TextWeight;
  tabular?: boolean;
  children: React.ReactNode;
}

const SIZE_MAP: Record<TextSize, string> = {
  xs: 'text-[var(--mr-text-xs)]',
  sm: 'text-[var(--mr-text-sm)]',
  base: 'text-[var(--mr-text-base)]',
  lg: 'text-[var(--mr-text-lg)]',
};

const TONE_MAP: Record<TextTone, string> = {
  default: 'text-[var(--mr-fg)]',
  secondary: 'text-[var(--mr-fg-secondary)]',
  muted: 'text-[var(--mr-muted)]',
  accent: 'text-[var(--mr-accent)]',
  success: 'text-[var(--mr-success)]',
  danger: 'text-[var(--mr-danger)]',
};

const WEIGHT_MAP: Record<TextWeight, string> = {
  normal: 'font-normal',
  medium: 'font-medium',
  semibold: 'font-semibold',
  bold: 'font-bold',
};

export function Text({
  as = 'p',
  size = 'sm',
  tone = 'default',
  weight = 'normal',
  tabular = false,
  className,
  children,
  ...rest
}: TextProps) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        SIZE_MAP[size],
        TONE_MAP[tone],
        WEIGHT_MAP[weight],
        tabular && 'tabular-nums',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
