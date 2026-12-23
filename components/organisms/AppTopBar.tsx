'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, LogIn, Moon, Sun, User, X } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { usePWAInstall } from '@/hooks/usePWAInstall';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/categories', label: 'Categories' },
  { href: '/offline', label: 'Offline' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function AppTopBar() {
  const pathname = usePathname();
  const { user, theme, setTheme } = useReader();
  const { isInstalled, showFallbackGuide, triggerInstall, dismissGuide } = usePWAInstall();

  const isDark = theme === 'dark';

  return (
    <header
      data-nosnippet
      className="sticky top-0 z-40 h-12 border-b border-[var(--mr-border)] bg-[var(--mr-bg)]/92 backdrop-blur-md md:h-[52px]"
    >
      <div className="mx-auto flex h-full max-w-[1152px] items-center justify-between gap-4 px-[var(--mr-space-page-x)]">
        {/* Left: Brand mark */}
        <Link
          href="/"
          className="font-display inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-bold tracking-[-0.02em] text-[var(--mr-fg)] sm:text-[16px]"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--mr-accent)] font-mono text-xs font-semibold text-[var(--mr-accent-fg)]"
          >
            M
          </span>
          <span>MegaRead</span>
        </Link>

        {/* Center: Desktop primary text navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex h-[52px] shrink-0 items-center whitespace-nowrap text-[14px] font-medium transition-colors ${
                  active
                    ? 'font-semibold text-[var(--mr-accent)]'
                    : 'text-[var(--mr-fg-secondary)] hover:text-[var(--mr-fg)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--mr-accent)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Compact icon actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          {!isInstalled && (
            <button
              type="button"
              onClick={() => void triggerInstall()}
              aria-label="Install MegaRead app"
              title="Install app"
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] px-2 text-[12px] font-medium text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)] sm:px-2.5"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[var(--mr-accent)]" aria-hidden="true" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-fg-secondary)] transition-colors hover:bg-[var(--mr-surface-hover)] hover:text-[var(--mr-fg)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-[var(--mr-warn)]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <Link
            href={user ? '/dashboard' : '/auth/signin'}
            aria-label={user ? 'Open account dashboard' : 'Sign in'}
            title={user ? 'Account dashboard' : 'Sign in'}
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--mr-accent)] px-2.5 text-[12px] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
          >
            {user ? (
              <>
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden max-w-20 truncate sm:inline">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              </>
            ) : (
              <>
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Sign in</span>
              </>
            )}
          </Link>
        </div>
      </div>

      {/* Accessible PWA Install fallback guide when native prompt is unavailable */}
      {showFallbackGuide && (
        <div
          role="dialog"
          aria-label="Install MegaRead"
          className="fixed inset-x-4 top-14 z-50 mx-auto max-w-md rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-elevated)] p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3 text-start">
            <div>
              <p className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
                Install MegaRead on your device
              </p>
              <p className="mt-1 text-[var(--mr-text-xs)] leading-relaxed text-[var(--mr-muted)]">
                Open your browser menu and choose “Add to Home Screen” or “Install App” for full-screen offline reading.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissGuide}
              aria-label="Close install instructions"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--mr-muted)] hover:bg-[var(--mr-surface-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
