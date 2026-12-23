import React from 'react';
import { ChevronRight } from 'lucide-react';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import type { BookCardData } from '@/components/molecules/BookGridItem';
import { cn } from '@/lib/utils';

export interface BookListItemProps {
  book: BookCardData;
  LinkComponent?: React.ElementType;
  showSummary?: boolean;
  className?: string;
}

export function BookListItem({
  book,
  LinkComponent = 'a',
  showSummary = false,
  className,
}: BookListItemProps) {
  return (
    <article className={cn('group', className)}>
      <LinkComponent
        href={book.canonicalPath}
        className="flex items-center gap-3 rounded-xl px-2 py-3 text-start transition-colors hover:bg-[var(--mr-surface-subtle)] sm:gap-4 sm:px-3"
      >
        <BookMonogram
          slug={book.slug}
          title={book.title}
          categorySlug={book.categorySlug}
          size="md"
          className="transition-transform duration-150 ease-[var(--mr-ease)] group-hover:scale-[1.03]"
        />

        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-[var(--mr-text-xs)] font-medium text-[var(--mr-accent)]">
            {book.categoryName}
          </p>
          <h3 className="font-display line-clamp-1 text-[var(--mr-text-card)] font-semibold leading-[1.35] tracking-[-0.015em] text-[var(--mr-fg)] transition-colors group-hover:text-[var(--mr-accent)]">
            {book.title}
          </h3>
          {showSummary && book.shortDescription && (
            <p className="line-clamp-1 text-[var(--mr-text-xs)] text-[var(--mr-fg-secondary)]">
              {book.shortDescription}
            </p>
          )}
          <p className="truncate text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
            <span>{book.author}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">
              {book.chapterCount} ch · {book.estTotalMins} min
            </span>
          </p>
        </div>

        <ChevronRight
          className="h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--mr-accent)] rtl:rotate-180"
          aria-hidden="true"
        />
      </LinkComponent>
    </article>
  );
}
