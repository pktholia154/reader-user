import React from 'react';
import Link from 'next/link';
import type { PublicBookDto } from '@/lib/contract/types';
import { BookGridItem } from '@/components/molecules/BookGridItem';

export function BookCard({ book }: { book: PublicBookDto }) {
  return <BookGridItem book={book} LinkComponent={Link} />;
}
