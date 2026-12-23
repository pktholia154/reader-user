import React from 'react';
import { Breadcrumb, type BreadcrumbItem } from '@/components/molecules/Breadcrumb';
import { cn } from '@/lib/utils';

export interface PageShellProps {
  breadcrumbs?: BreadcrumbItem[];
  LinkComponent?: React.ElementType;
  dir?: 'ltr' | 'rtl';
  maxWidth?: 'narrow' | 'medium' | 'wide';
  children: React.ReactNode;
  className?: string;
}

const WIDTH_CLASSES: Record<NonNullable<PageShellProps['maxWidth']>, string> = {
  narrow: 'max-w-3xl',
  medium: 'max-w-5xl',
  wide: 'max-w-[1152px]',
};

export function PageShell({
  breadcrumbs,
  LinkComponent = 'a',
  dir,
  maxWidth = 'wide',
  children,
  className,
}: PageShellProps) {
  return (
    <div
      dir={dir}
      className={cn(
        'mx-auto w-full px-[var(--mr-space-page-x)] pt-4 pb-20 md:pt-6 md:pb-14',
        WIDTH_CLASSES[maxWidth],
        className
      )}
    >
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb
          items={breadcrumbs}
          LinkComponent={LinkComponent}
          className="mb-3 md:mb-5"
        />
      )}
      {children}
    </div>
  );
}
