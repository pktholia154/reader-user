import React from 'react';
import { BookMonogram } from '@/components/atoms/BookMonogram';
import { cn } from '@/lib/utils';

export interface BookCardData {
  id: string;
  slug: string;
  canonicalPath: string;
  title: string;
  author: string;
  categoryName: string;
  categorySlug: string;
  chapterCount: number;
  estTotalMins: number;
  language?: string;
  shortDescription?: string;
}

export interface BookGridItemProps {
  book: BookCardData;
  LinkComponent?: React.ElementType;
  className?: string;
}

export function BookGridItem({
  book,
  LinkComponent = 'a',
  className,
}: BookGridItemProps) {
  return (
    <article className={cn('group flex flex-col text-start', className)}>
      <LinkComponent
        href={book.canonicalPath}
        className="block rounded-xl focus-visible:outline-offset-4"
      >
        {/* Breathing space around thumbnail so it sits cleanly inside its grid slot */}
        <div className="px-1.5 pt-1 pb-0.5 sm:px-2 sm:pt-1.5">
          <BookMonogram
            slug={book.slug}
            title={book.title}
            categorySlug={book.categorySlug}
            size="fill"
            className="transition-transform duration-150 ease-[var(--mr-ease)] group-hover:scale-[1.03]"
          />
        </div>

        <div className="mt-2 space-y-0.5 px-0.5">
          <h3 className="font-display line-clamp-2 text-[13.5px] font-semibold leading-[1.34] tracking-[-0.01em] text-[var(--mr-fg)] transition-colors group-hover:text-[var(--mr-accent)] sm:text-[14.5px]">
            {book.title}
          </h3>
          <p className="truncate text-[12px] text-[var(--mr-muted)]">
            {book.author}
          </p>
          <p className="truncate text-[11.5px] text-[var(--mr-muted)]">
            <span>{book.categoryName}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{book.chapterCount} ch</span>
          </p>
        </div>
      </LinkComponent>
    </article>
  );
}
