import React from 'react';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { cn } from '@/lib/utils';

export interface SectionHeaderProps {
  id?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  id,
  title,
  subtitle,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div className="min-w-0 text-start">
        <Heading as="h2" id={id} scale="xl" className="truncate">
          {title}
        </Heading>
        {subtitle && (
          <Text size="xs" tone="muted" className="mt-0.5 line-clamp-1">
            {subtitle}
          </Text>
        )}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export interface StatInlineProps {
  label: string;
  value: string | number;
  detail?: string;
  className?: string;
}

export function StatInline({ label, value, detail, className }: StatInlineProps) {
  return (
    <div className={cn('min-w-0 text-start', className)}>
      <dt className="text-[var(--mr-text-xs)] font-medium text-[var(--mr-muted)]">{label}</dt>
      <dd className="font-mono mt-0.5 text-[var(--mr-text-xl)] font-semibold tabular-nums text-[var(--mr-fg)]">
        {value}
      </dd>
      {detail && (
        <p className="mt-0.5 font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
          {detail}
        </p>
      )}
    </div>
  );
}
