'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid2x2, Home, LayoutDashboard, WifiOff } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';

const MOBILE_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/categories', label: 'Categories', icon: Grid2x2 },
  { href: '/offline', label: 'Offline', icon: WifiOff },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export function MobileBottomBar() {
  const pathname = usePathname();
  const { profile } = useReader();

  // Hide app tab bar inside chapter reader where the dedicated reader dock takes over
  const isChapterReader = /^\/books\/[^/]+\/[^/]+/.test(pathname);
  if (isChapterReader) return null;

  const dashboardCount = profile.bookmarks.length + profile.mistakeBank.length;

  return (
    <nav
      data-nosnippet
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--mr-border)] bg-[var(--mr-bg)]/90 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid h-[56px] max-w-lg grid-cols-4 items-stretch">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const badgeCount = item.href === '/dashboard' && dashboardCount > 0 ? dashboardCount : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'font-semibold text-[var(--mr-accent)]'
                  : 'text-[var(--mr-muted)] hover:text-[var(--mr-fg)]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-4 top-0 h-[2px] rounded-b bg-[var(--mr-accent)]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {badgeCount > 0 && (
                  <span className="absolute -top-1.5 -end-3 inline-flex min-w-[16px] items-center justify-center rounded-md bg-[var(--mr-accent)] px-1 font-mono text-[9px] font-semibold leading-[14px] text-[var(--mr-accent-fg)]">
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
