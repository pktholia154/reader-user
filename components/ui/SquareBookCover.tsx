import React from 'react';
import { BookMonogram } from '@/components/atoms/BookMonogram';

export interface SquareBookCoverProps {
  slug: string;
  title: string;
  categorySlug?: string;
  className?: string;
  author?: string;
  categoryName?: string;
  language?: string;
  dir?: 'ltr' | 'rtl';
  chapterCount?: number;
  totalQuestions?: number;
}

export function SquareBookCover({
  slug,
  title,
  categorySlug,
  className,
}: SquareBookCoverProps) {
  return (
    <BookMonogram
      slug={slug}
      title={title}
      categorySlug={categorySlug}
      size="fill"
      className={className}
    />
  );
}
