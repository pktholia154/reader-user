'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/library/bookmarks', label: 'Bookmarks' },
  { href: '/library/notes', label: 'Notes' },
  { href: '/library/review', label: 'Review' },
  { href: '/achievements', label: 'Achievements' },
  { href: '/account', label: 'Settings' },
];

export function WorkspaceNav() {
  const pathname = usePathname();
  return (
    <nav
      data-nosnippet
      aria-label="Dashboard sections"
      className="mr-no-scrollbar mb-6 flex items-center gap-1.5 overflow-x-auto border-b border-[var(--mr-border)] pb-3"
    >
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-9 shrink-0 items-center rounded-lg border px-3.5 text-[var(--mr-text-xs)] font-semibold transition-colors whitespace-nowrap ${
              active
                ? 'border-[var(--mr-accent)] bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                : 'border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg-secondary)] hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
