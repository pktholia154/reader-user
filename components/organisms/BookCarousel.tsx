'use client';

import React from 'react';
import Link from 'next/link';
import { BookGridItem, type BookCardData } from '@/components/molecules/BookGridItem';
import { SectionHeader } from '@/components/molecules/SectionHeader';
import { CarouselControls } from '@/components/molecules/CarouselControls';
import { useCarouselScroll } from '@/hooks/useCarouselScroll';

export interface BookCarouselProps {
  id: string;
  title: string;
  subtitle?: string;
  books: BookCardData[];
  viewAllHref?: string;
}

/**
 * Unboxed responsive horizontal book carousel (3.5 mobile / 5.5 tablet / 7.5 desktop)
 * with WCAG 2.2 SC 2.5.7 single-tap controls.
 */
export function BookCarousel({
  id,
  title,
  subtitle,
  books,
  viewAllHref,
}: BookCarouselProps) {
  const { trackRef, canPrev, canNext, scrollPrev, scrollNext } = useCarouselScroll();

  if (books.length === 0) return null;

  return (
    <section aria-labelledby={id} className="space-y-3 md:space-y-4">
      <SectionHeader
        id={id}
        title={title}
        subtitle={subtitle}
        action={
          <div className="flex items-center gap-2">
            {viewAllHref && (
              <Link
                href={viewAllHref}
                className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] hover:underline"
              >
                See all
              </Link>
            )}
            <CarouselControls
              label={title}
              onPrev={scrollPrev}
              onNext={scrollNext}
              canPrev={canPrev}
              canNext={canNext}
            />
          </div>
        }
      />

      <div
        ref={trackRef}
        role="region"
        aria-label={`${title} carousel`}
        className="mr-carousel-track mr-no-scrollbar"
      >
        {books.map((book) => (
          <div key={book.id} className="mr-carousel-item">
            <BookGridItem book={book} LinkComponent={Link} />
          </div>
        ))}
      </div>
    </section>
  );
}
