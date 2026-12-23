'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import type { FontChoice, ThemeMode } from '@/lib/contract/types';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';

export default function AccountSettingsPage() {
  const {
    user,
    profile,
    theme,
    setTheme,
    setFontPref,
    setFontScale,
    setMeasureCh,
    updatePreferences,
    logOut,
    resetLocalAccount,
  } = useReader();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [alias, setAlias] = useState(profile.alias);
  const [dailyGoalMins, setDailyGoalMins] = useState(profile.dailyGoalMins);
  const [optInLeaderboard, setOptInLeaderboard] = useState(profile.optInLeaderboard);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({
      displayName: displayName.trim() || 'Scholar',
      alias: alias.trim() || 'Scholar_01',
      dailyGoalMins,
      optInLeaderboard,
    });
    setSavedMsg('Preferences saved.');
    setTimeout(() => setSavedMsg(null), 2400);
  };

  return (
    <PageShell
      maxWidth="narrow"
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <WorkspaceNav />

      <header className="space-y-1 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          Settings
        </Heading>
        <Text size="sm" tone="muted">
          Reading ergonomics, daily goals, privacy, and account controls.
        </Text>
      </header>

      <Divider />

      <form onSubmit={handleSaveProfile} className="space-y-5 py-8 text-start">
        <Heading as="h2" scale="xl">
          Profile & Privacy
        </Heading>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="display-name" className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
              Display Name
            </label>
            <input
              id="display-name"
              type="text"
              autoComplete="name"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:bg-[var(--mr-surface-elevated)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cohort-alias" className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
              Cohort Alias
            </label>
            <input
              id="cohort-alias"
              type="text"
              autoComplete="nickname"
              maxLength={32}
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:bg-[var(--mr-surface-elevated)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="daily-goal" className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
            Daily Study Goal
          </label>
          <select
            id="daily-goal"
            value={dailyGoalMins}
            onChange={(e) => setDailyGoalMins(Number(e.target.value))}
            className="mt-1.5 min-h-11 rounded-xl bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
          >
            <option value={10}>10 minutes / day (Light)</option>
            <option value={20}>20 minutes / day (Steady)</option>
            <option value={45}>45 minutes / day (Intensive)</option>
          </select>
        </div>

        <label className="flex items-start gap-3 text-[var(--mr-text-sm)] text-[var(--mr-fg)]">
          <input
            type="checkbox"
            checked={optInLeaderboard}
            onChange={(e) => setOptInLeaderboard(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[var(--mr-accent)]"
          />
          <span>
            Opt into Weekly Cohort Leagues (anonymized alias only; zero email shared).
          </span>
        </label>

        <div className="flex items-center justify-between pt-1">
          <span role="status" className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-success)]">
            {savedMsg || ''}
          </span>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)]"
          >
            Save Preferences
          </button>
        </div>
      </form>

      <Divider />

      <section className="space-y-5 py-8 text-start">
        <Heading as="h2" scale="xl">
          Reading Ergonomics
        </Heading>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">Theme</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['light', 'sepia', 'dark'] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-pressed={theme === t}
                  className={`min-h-11 rounded-full text-[var(--mr-text-xs)] font-semibold capitalize transition-colors ${
                    theme === t
                      ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                      : 'bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
              Sans Spacing Preset
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'sans', label: 'Standard' },
                  { id: 'serif', label: 'Compact' },
                  { id: 'dyslexic', label: 'Wide' },
                ] as Array<{ id: FontChoice; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontPref(f.id)}
                  aria-pressed={profile.fontPref === f.id}
                  className={`min-h-11 rounded-full text-[var(--mr-text-xs)] font-semibold transition-colors ${
                    profile.fontPref === f.id
                      ? 'bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]'
                      : 'bg-[var(--mr-surface-subtle)] text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
            Text Size:{' '}
            <strong className="font-semibold text-[var(--mr-fg)] tabular-nums">
              {profile.fontScale}px
            </strong>
            <input
              type="range"
              min={16}
              max={24}
              value={profile.fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--mr-accent)]"
            />
          </label>
          <label className="block text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
            Line Measure:{' '}
            <strong className="font-semibold text-[var(--mr-fg)] tabular-nums">
              {profile.measureCh}ch
            </strong>
            <input
              type="range"
              min={58}
              max={76}
              value={profile.measureCh}
              onChange={(e) => setMeasureCh(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--mr-accent)]"
            />
          </label>
        </div>
      </section>

      <Divider />

      <section className="space-y-4 pt-8 text-start">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading as="h2" scale="xl">
              Account & Data
            </Heading>
            <Text size="xs" tone="muted" className="mt-0.5">
              {user
                ? `Signed in as ${user.email || user.displayName} (${profile.plan})`
                : 'Studying in local guest mode.'}
            </Text>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => void logOut()}
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--mr-surface-subtle)] px-5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/auth/signin"
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--mr-accent)] px-5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)]"
            >
              Sign in
            </Link>
          )}
        </div>

        <div className="pt-2">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-danger)] hover:underline"
            >
              Reset local progress & study data
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[var(--mr-text-xs)] text-[var(--mr-danger)]">
                Permanently clear local progress, notes, and bookmarks?
              </span>
              <button
                type="button"
                onClick={async () => {
                  await resetLocalAccount();
                  setConfirmDelete(false);
                }}
                className="inline-flex min-h-10 items-center rounded-full bg-[var(--mr-danger)] px-4 text-[var(--mr-text-xs)] font-semibold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex min-h-10 items-center rounded-full bg-[var(--mr-surface-subtle)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
