'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bookmark,
  ChevronRight,
  NotebookPen,
  RotateCcw,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider, ProgressBar } from '@/components/atoms/Primitives';
import { SectionHeader, StatInline } from '@/components/molecules/SectionHeader';

export function DashboardHub() {
  const { user, profile, levelProgress } = useReader();
  const [mountTs] = useState(() => Date.now());

  const completedChapters = Object.values(profile.chaptersCompleted).filter(
    (c) => c.section1Completed
  );

  const dueMistakes = useMemo(
    () => profile.mistakeBank.filter((m) => new Date(m.nextReviewAt).getTime() <= mountTs),
    [profile.mistakeBank, mountTs]
  );

  const heatmapDays = useMemo(() => {
    const days: Array<{ key: string; mins: number }> = [];
    for (let i = 27; i >= 0; i -= 1) {
      const d = new Date(mountTs - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      days.push({ key, mins: profile.studyDays[key] || 0 });
    }
    return days;
  }, [profile.studyDays, mountTs]);

  const quickLinks = [
    {
      href: '/library/bookmarks',
      icon: Bookmark,
      title: 'Bookmarks',
      detail: `${profile.bookmarks.length} saved`,
    },
    {
      href: '/library/notes',
      icon: NotebookPen,
      title: 'Study Notes',
      detail: `${profile.annotations.length} notes`,
    },
    {
      href: '/library/review',
      icon: RotateCcw,
      title: 'Spaced Review',
      detail: `${dueMistakes.length} due now`,
    },
    {
      href: '/offline',
      icon: WifiOff,
      title: 'Offline Vault',
      detail: 'Device packs',
    },
    {
      href: '/achievements',
      icon: Award,
      title: 'Achievements',
      detail: levelProgress.rankTier,
    },
    {
      href: '/account',
      icon: Settings,
      title: 'Settings',
      detail: `${profile.dailyGoalMins}m daily goal`,
    },
  ];

  return (
    <div className="space-y-6">
      <WorkspaceNav />

      {/* Editorial Profile & Level Header Card */}
      <header className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-5 text-start">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-[var(--mr-text-xs)] font-medium text-[var(--mr-accent)]">
              {levelProgress.rankTier} · Level {levelProgress.level}
            </p>
            <Heading as="h1" scale="3xl">
              {profile.displayName}
            </Heading>
            <Text size="xs" tone="muted">
              {user ? user.email : 'Local guest workspace · Sign in to sync across devices'}
            </Text>
          </div>

          {!user && (
            <Link
              href="/auth/signin"
              className="inline-flex min-h-9 items-center rounded-lg bg-[var(--mr-accent)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-colors hover:bg-[var(--mr-accent-hover)]"
            >
              Sign in to Sync
            </Link>
          )}
        </div>

        <div className="mt-4 space-y-1.5 border-t border-[var(--mr-border)] pt-4">
          <div className="flex items-center justify-between font-mono text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
            <span>{profile.xp.toLocaleString()} XP earned</span>
            <span>
              {Math.max(0, levelProgress.nextLevelXp - profile.xp).toLocaleString()} XP to Lv.
              {levelProgress.level + 1}
            </span>
          </div>
          <ProgressBar value={levelProgress.progressPct} label="Level progress" />
        </div>
      </header>

      {/* Compact Stat Cards Row */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4">
          <StatInline
            label="Streak"
            value={`${profile.streakCurrent}d`}
            detail={`Best ${profile.streakLongest}d`}
          />
        </div>
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4">
          <StatInline
            label="Chapters Done"
            value={completedChapters.length}
            detail="Section 1 verified"
          />
        </div>
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4">
          <StatInline
            label="Review Queue"
            value={dueMistakes.length}
            detail={`${profile.mistakesClearedTotal} cleared`}
          />
        </div>
        <div className="rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4">
          <StatInline
            label="Daily Goal"
            value={`${profile.dailyGoalMins}m`}
            detail={`${profile.freezeTokens} freeze token`}
          />
        </div>
      </dl>

      {/* 28-Day Study Activity */}
      <section
        aria-labelledby="activity-heading"
        className="space-y-4 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4 sm:p-5"
      >
        <SectionHeader
          id="activity-heading"
          title="Study Consistency"
          subtitle="Last 28 days of active study"
        />
        <div className="grid grid-cols-7 gap-2 sm:grid-cols-14">
          {heatmapDays.map((day) => {
            const intensity =
              day.mins >= 35
                ? 'bg-[var(--mr-accent)] border-transparent'
                : day.mins >= 18
                  ? 'bg-[var(--mr-accent)]/60 border-transparent'
                  : day.mins > 0
                    ? 'bg-[var(--mr-accent)]/28 border-transparent'
                    : 'bg-[var(--mr-surface-subtle)] border-[var(--mr-border)]';
            return (
              <div
                key={day.key}
                title={`${day.key}: ${day.mins} min`}
                className={`aspect-square rounded-md border ${intensity}`}
              />
            );
          })}
        </div>
      </section>

      <Divider />

      {/* Workspace Directory */}
      <section aria-labelledby="workspace-tools-heading" className="space-y-4">
        <SectionHeader id="workspace-tools-heading" title="Your Workspace" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface)] p-4 text-start transition-colors hover:border-[var(--mr-accent-border)] hover:bg-[var(--mr-surface-subtle)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] text-[var(--mr-accent)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display truncate text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] group-hover:text-[var(--mr-accent)]">
                      {item.title}
                    </p>
                    <p className="font-mono truncate text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
                      {item.detail}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--mr-accent)] rtl:rotate-180"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
