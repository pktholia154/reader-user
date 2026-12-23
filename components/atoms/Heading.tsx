import React from 'react';
import { cn } from '@/lib/utils';

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
type HeadingScale = 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';

export interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingTag;
  scale?: HeadingScale;
  children: React.ReactNode;
}

const SCALE_CLASSES: Record<HeadingScale, string> = {
  sm: 'text-[var(--mr-text-sm)] font-semibold tracking-[-0.01em] leading-[1.35]',
  base: 'text-[var(--mr-text-card)] font-semibold tracking-[-0.015em] leading-[1.35]',
  lg: 'text-[var(--mr-text-lg)] font-semibold tracking-[-0.015em] leading-[1.32]',
  xl: 'text-[var(--mr-text-xl)] font-semibold tracking-[-0.02em] leading-[1.28]',
  '2xl': 'text-[var(--mr-text-2xl)] font-bold tracking-[-0.02em] leading-[1.24]',
  '3xl': 'text-[var(--mr-text-3xl)] font-bold tracking-[-0.025em] leading-[1.22]',
};

export function Heading({
  as = 'h2',
  scale = 'xl',
  className,
  children,
  ...rest
}: HeadingProps) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        'font-display text-[var(--mr-fg)] [text-wrap:balance]',
        SCALE_CLASSES[scale],
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
