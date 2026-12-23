'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Download, Trophy } from 'lucide-react';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import { useReader } from '@/components/providers/ReaderProvider';
import { WorkspaceNav } from '@/components/workspace/WorkspaceNav';
import { BADGE_DEFINITIONS } from '@/lib/core/gamification';
import { getFirebaseDb } from '@/lib/firebase/client';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider, ProgressBar } from '@/components/atoms/Primitives';
import { SectionHeader } from '@/components/molecules/SectionHeader';

const RANK_LADDER = [
  { tier: 'Initiate', range: 'L1 – L4', desc: 'First principles and foundational reading habits.' },
  { tier: 'Apprentice', range: 'L5 – L9', desc: 'Consistent weekly streaks and summative mastery.' },
  { tier: 'Scholar', range: 'L10 – L19', desc: 'Cross-disciplinary mastery and review clearance.' },
  { tier: 'Fellow', range: 'L20 – L34', desc: 'Complete textbook syllabi and exam precision.' },
  { tier: 'Laureate', range: 'L35 – L49', desc: 'Multilingual study across LTR and RTL editions.' },
  { tier: 'Polymath', range: 'L50+', desc: 'Sustained excellence across academic domains.' },
];

interface CohortEntry {
  alias: string;
  weeklyXp: number;
  level: number;
}

function getCurrentIsoWeekKey(): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const weekNum =
    1 +
    Math.round(
      ((target.getTime() - firstThursday.getTime()) / 86400000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7
    );
  return `${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export default function AchievementsPage() {
  const { profile, levelProgress } = useReader();
  const [cohortEntries, setCohortEntries] = useState<CohortEntry[]>([]);
  const [cohortLoaded, setCohortLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const weekKey = getCurrentIsoWeekKey();
    const db = getFirebaseDb();
    getDocs(query(collection(db, 'leaderboards', weekKey, 'cohorts'), limit(20)))
      .then((snap) => {
        if (!active) return;
        const rows: CohortEntry[] = snap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              alias: String(data.alias || d.id),
              weeklyXp: Number(data.weeklyXp || data.xp || 0),
              level: Number(data.level || 1),
            };
          })
          .filter((r) => r.alias);
        setCohortEntries(rows);
      })
      .catch(() => {
        if (active) setCohortEntries([]);
      })
      .finally(() => {
        if (active) setCohortLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const completedChapters = useMemo(
    () => Object.values(profile.chaptersCompleted).filter((c) => c.section1Completed),
    [profile.chaptersCompleted]
  );
  const completedCount = completedChapters.length;
  const perfectCount = Object.values(profile.chaptersCompleted).filter(
    (c) => c.bestScore === 100
  ).length;

  const certificateTrack = useMemo(() => {
    if (completedChapters.length === 0) {
      return 'MegaRead Self-Study Mastery Track';
    }
    const latest = [...completedChapters].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    )[0];
    const formattedTitle = latest.bookSlug
      .split('-')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
    return `${formattedTitle} · ${completedCount} ${completedCount === 1 ? 'Chapter' : 'Chapters'} Completed`;
  }, [completedChapters, completedCount]);

  const badgeProgressMap: Record<string, number> = {
    'first-principles': Math.min(1, completedCount),
    'flawless-logic': Math.min(1, perfectCount),
    'polyglot-reader': Math.min(2, profile.languagesRead.length),
    'deep-diver': completedCount >= 3 ? 1 : 0,
    'interactive-explorer': Math.min(3, completedCount),
    'mistake-crusher': Math.min(25, profile.mistakesClearedTotal),
  };

  const verificationId = `MR-${new Date().getFullYear()}-${profile.alias.toUpperCase().slice(0, 6)}-${profile.xp}`;

  const handleDownloadCertificate = () => {
    const safeName = profile.displayName.replace(/[<>&]/g, '');
    const safeTrack = certificateTrack.replace(/[<>&]/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600">
      <rect width="960" height="600" fill="#f7f7f9"/>
      <rect x="32" y="32" width="896" height="536" rx="20" fill="#ffffff" stroke="#2563eb" stroke-width="2"/>
      <text x="480" y="116" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="700" fill="#2563eb" letter-spacing="4">MEGAREAD ACADEMIC CERTIFICATE OF MASTERY</text>
      <text x="480" y="216" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="44" font-weight="700" fill="#0f172a">${safeName}</text>
      <text x="480" y="274" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" fill="#475569">Recognized as ${levelProgress.rankTier} (Level ${levelProgress.level})</text>
      <text x="480" y="336" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="600" fill="#0f172a">${safeTrack}</text>
      <line x1="220" y1="414" x2="740" y2="414" stroke="#e2e8f0" stroke-width="1"/>
      <text x="480" y="464" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" fill="#64748b">Verification ID: ${verificationId} · Earned XP: ${profile.xp}</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `megaread-certificate-${verificationId.toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Achievements' },
      ]}
    >
      <WorkspaceNav />

      <header className="space-y-1 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          Achievements & Credentials
        </Heading>
        <Text size="sm" tone="muted">
          Academic badges, rank milestones, verifiable SVG certificates, and opt-in cohort standings.
        </Text>
      </header>

      <Divider />

      <section className="py-8">
        <SectionHeader title="Academic Badges" className="mb-5" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_DEFINITIONS.map((b) => {
            const current = badgeProgressMap[b.id] || 0;
            const pct = Math.min(100, Math.round((current / b.target) * 100));
            const unlocked = current >= b.target;
            return (
              <article key={b.id} className="rounded-2xl bg-[var(--mr-surface-subtle)] p-5 text-start">
                <div className="flex items-center justify-between text-[var(--mr-text-xs)]">
                  <span className="font-semibold text-[var(--mr-accent)]">{b.tier} Tier</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      unlocked ? 'text-[var(--mr-success)]' : 'text-[var(--mr-muted)]'
                    }`}
                  >
                    {unlocked ? 'Unlocked' : `${current} / ${b.target}`}
                  </span>
                </div>
                <h3 className="font-display mt-2 flex items-center gap-2 text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
                  <Award className="h-4 w-4 text-[var(--mr-accent)]" aria-hidden="true" />
                  {b.name}
                </h3>
                <p className="mt-1 text-[var(--mr-text-xs)] leading-relaxed text-[var(--mr-muted)]">
                  {b.description}
                </p>
                <ProgressBar value={pct} label={b.name} className="mt-4" />
              </article>
            );
          })}
        </div>
      </section>

      <Divider />

      <section className="py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-start">
            <Heading as="h2" scale="xl">
              Completion Certificate
            </Heading>
            <Text size="xs" tone="muted" className="mt-0.5" tabular>
              Print-ready SVG credential · ID {verificationId}
            </Text>
          </div>
          <button
            type="button"
            onClick={handleDownloadCertificate}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--mr-accent)] px-5 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent-fg)] transition-opacity hover:opacity-90"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download SVG
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-[var(--mr-surface-subtle)] px-6 py-10 text-center">
          <p className="text-[var(--mr-text-xs)] font-semibold tracking-[0.18em] text-[var(--mr-accent)] uppercase">
            MegaRead Certificate of Mastery
          </p>
          <p className="font-display mt-3 text-[var(--mr-text-2xl)] font-bold text-[var(--mr-fg)]">
            {profile.displayName}
          </p>
          <p className="mt-1.5 text-[var(--mr-text-sm)] text-[var(--mr-muted)] tabular-nums">
            {levelProgress.rankTier} (Level {levelProgress.level}) · {profile.xp.toLocaleString()} XP
          </p>
          <p className="mt-3 text-[var(--mr-text-xs)] text-[var(--mr-muted)] tabular-nums">
            ID: {verificationId}
          </p>
        </div>
      </section>

      <Divider />

      <div className="grid gap-10 pt-8 lg:grid-cols-2">
        <section className="text-start">
          <Heading as="h2" scale="xl">
            Scholar Rank Ladder
          </Heading>
          <ol className="mt-4 divide-y divide-[var(--mr-hairline)]">
            {RANK_LADDER.map((r) => {
              const isCurrent = r.tier === levelProgress.rankTier;
              return (
                <li key={r.tier} className="flex items-start justify-between gap-4 py-3 text-[var(--mr-text-sm)]">
                  <div>
                    <p className="font-semibold text-[var(--mr-fg)]">
                      {r.tier}
                      {isCurrent && (
                        <span className="ms-2 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)]">
                          · Current
                        </span>
                      )}
                    </p>
                    <p className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">{r.desc}</p>
                  </div>
                  <span className="shrink-0 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] tabular-nums">
                    {r.range}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="text-start">
          <div className="flex items-center justify-between">
            <Heading as="h2" scale="xl">
              Weekly Cohort League
            </Heading>
            <Trophy className="h-4 w-4 text-[var(--mr-warn)]" aria-hidden="true" />
          </div>
          <Text size="xs" tone="muted" className="mt-1">
            Opt-in privacy cohorts using anonymized aliases only.
          </Text>
          <div className="mt-4 divide-y divide-[var(--mr-hairline)]">
            {(() => {
              const combined = [
                ...cohortEntries,
                ...(profile.optInLeaderboard
                  ? [{ alias: `${profile.alias} (You)`, weeklyXp: profile.xp, level: levelProgress.level }]
                  : []),
              ].sort((a, b) => b.weeklyXp - a.weeklyXp);

              if (!cohortLoaded) {
                return (
                  <p className="py-6 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                    Loading cohort standings...
                  </p>
                );
              }

              if (combined.length === 0) {
                return (
                  <p className="py-6 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                    No cohort standings published for this week yet. Opt in from Settings to participate.
                  </p>
                );
              }

              return combined.map((entry, idx) => (
                <div
                  key={`${entry.alias}-${idx}`}
                  className="flex items-center justify-between py-3 text-[var(--mr-text-sm)] tabular-nums"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]">
                      #{idx + 1}
                    </span>
                    <span className="font-medium text-[var(--mr-fg)]">{entry.alias}</span>
                  </span>
                  <span className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)]">
                    {entry.weeklyXp} XP · L{entry.level}
                  </span>
                </div>
              ));
            })()}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
