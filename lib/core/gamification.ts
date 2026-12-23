import type { SummativeQuestion } from '../contract/types';

export type ScholarRankTier =
  | 'Initiate'
  | 'Apprentice'
  | 'Scholar'
  | 'Fellow'
  | 'Laureate'
  | 'Polymath';

export interface LevelProgress {
  level: number;
  rankTier: ScholarRankTier;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpRequiredForNext: number;
  progressPct: number;
}

/**
 * Progressive XP curve from MegaRead spec:
 * XP(L) = Math.round(150 * L^1.45)
 */
export function xpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel === 1) return 0;
  return Math.round(150 * Math.pow(safeLevel - 1, 1.45));
}

export function getRankTier(level: number): ScholarRankTier {
  if (level >= 50) return 'Polymath';
  if (level >= 35) return 'Laureate';
  if (level >= 20) return 'Fellow';
  if (level >= 10) return 'Scholar';
  if (level >= 5) return 'Apprentice';
  return 'Initiate';
}

export function calculateLevelAndRank(totalXp: number): LevelProgress {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xp >= xpForLevel(level + 1) && level < 100) {
    level++;
  }
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const xpIntoLevel = xp - currentLevelXp;
  const xpRequiredForNext = Math.max(1, nextLevelXp - currentLevelXp);
  const progressPct = Math.min(100, Math.round((xpIntoLevel / xpRequiredForNext) * 100));

  return {
    level,
    rankTier: getRankTier(level),
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpRequiredForNext,
    progressPct,
  };
}

/**
 * Daily streak multiplier capped at 1.5x to keep leagues fair:
 * 1.0x (<3d) -> 1.1x (3d+) -> 1.25x (7d+) -> 1.5x (30d+)
 */
export function calculateStreakMultiplier(streakDays: number): number {
  if (streakDays >= 30) return 1.5;
  if (streakDays >= 7) return 1.25;
  if (streakDays >= 3) return 1.1;
  return 1.0;
}

export interface SummativeAttemptResult {
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  baseXp: number;
  masteryBonusXp: number;
  perfectBonusXp: number;
  streakMultiplier: number;
  totalXpAwarded: number;
  missedQuestionIds: string[];
  topicBreakdown: Array<{ topic: string; correct: number; total: number; pct: number }>;
  questionResults: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
  }>;
}

export function scoreSummativeAttempt(
  questions: SummativeQuestion[],
  selectedAnswers: Record<string, number>,
  streakDays = 0,
  isFirstPerfect = true
): SummativeAttemptResult {
  const totalQuestions = questions.length;
  let correctCount = 0;
  const missedQuestionIds: string[] = [];
  const topicStats = new Map<string, { correct: number; total: number }>();
  const questionResults: SummativeAttemptResult['questionResults'] = [];

  for (const q of questions) {
    const selected = typeof selectedAnswers[q.id] === 'number' ? selectedAnswers[q.id] : -1;
    const isCorrect = selected === q.a;
    if (isCorrect) {
      correctCount++;
    } else {
      missedQuestionIds.push(q.id);
    }

    const entry = topicStats.get(q.topic) || { correct: 0, total: 0 };
    entry.total++;
    if (isCorrect) entry.correct++;
    topicStats.set(q.topic, entry);

    questionResults.push({
      questionId: q.id,
      selectedIndex: selected,
      correctIndex: q.a,
      isCorrect,
    });
  }

  const accuracyPct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const baseXp = correctCount * 10;
  const masteryBonusXp = accuracyPct >= 80 ? 40 : 0;
  const perfectBonusXp = accuracyPct === 100 && totalQuestions >= 10 && isFirstPerfect ? 75 : 0;
  const streakMultiplier = calculateStreakMultiplier(streakDays);
  const totalXpAwarded = Math.round(
    (baseXp + masteryBonusXp + perfectBonusXp) * streakMultiplier
  );

  const topicBreakdown = Array.from(topicStats.entries()).map(([topic, s]) => ({
    topic,
    correct: s.correct,
    total: s.total,
    pct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
  }));

  return {
    totalQuestions,
    correctCount,
    accuracyPct,
    baseXp,
    masteryBonusXp,
    perfectBonusXp,
    streakMultiplier,
    totalXpAwarded,
    missedQuestionIds,
    topicBreakdown,
    questionResults,
  };
}

export interface Sm2CardState {
  easeFactor: number;
  intervalDays: number;
  consecutiveCorrect: number;
}

/**
 * SM-2 Spaced Repetition scheduler for Mistake Bank clearance.
 * quality: 0..5 (3+ is passing recall; <3 resets interval to 1 day).
 */
export function sm2NextSchedule(
  card: Sm2CardState,
  quality: number,
  nowMs = Date.now()
): Sm2CardState & { nextReviewAt: string; clearedXp: number } {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let ease = Math.max(1.3, card.easeFactor || 2.5);
  let interval = Math.max(1, card.intervalDays || 1);
  let reps = Math.max(0, card.consecutiveCorrect || 0);

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) {
      interval = 1;
    } else if (reps === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * ease);
    }
    reps += 1;
  }

  ease = Math.max(1.3, Number((ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)));
  const nextReviewAt = new Date(nowMs + interval * 24 * 60 * 60 * 1000).toISOString();
  const clearedXp = q >= 3 ? 15 : 0;

  return {
    easeFactor: ease,
    intervalDays: interval,
    consecutiveCorrect: reps,
    nextReviewAt,
    clearedXp,
  };
}

/**
 * Generates a time-ordered UUIDv7 string for idempotent offline sync mutations.
 */
export function generateUuidV7(nowMs = Date.now()): string {
  const bytes = new Uint8Array(16);
  // 48-bit big-endian Unix timestamp in ms
  let ts = BigInt(nowMs);
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(ts & BigInt(0xff));
    ts >>= BigInt(8);
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes.subarray(6));
  } else {
    for (let i = 6; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  // Version 7 (0111)
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  // Variant RFC 4122 (10xx)
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Pillar 4 deep link sanitization allowlist:
 * strictly permits ^/(books|subjects|authors)/[a-z0-9/-]+$
 */
export function sanitizeDeepLinkPath(rawPath: string): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim().split('?')[0].split('#')[0];
  if (trimmed.includes('..') || trimmed.includes('//')) return null;
  const allowlist = /^\/(books|subjects|authors)\/[a-z0-9/-]+$/;
  return allowlist.test(trimmed) ? trimmed : null;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  target: number;
  category: 'reading' | 'mastery' | 'polyglot' | 'review';
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-principles',
    name: 'First Principles',
    description: 'Complete Section 1 reading in your first academic chapter.',
    tier: 'Bronze',
    target: 1,
    category: 'reading',
  },
  {
    id: 'flawless-logic',
    name: 'Flawless Logic',
    description: 'Score 100% on a summative assessment with at least 10 questions.',
    tier: 'Gold',
    target: 1,
    category: 'mastery',
  },
  {
    id: 'polyglot-reader',
    name: 'Polyglot Reader',
    description: 'Study published chapters across at least 2 languages including RTL.',
    tier: 'Silver',
    target: 2,
    category: 'polyglot',
  },
  {
    id: 'deep-diver',
    name: 'Deep Diver',
    description: 'Complete every published chapter in an entire textbook.',
    tier: 'Platinum',
    target: 1,
    category: 'reading',
  },
  {
    id: 'interactive-explorer',
    name: 'Interactive Explorer',
    description: 'Complete 3 chapters featuring mathematical plots or HTML5 simulations.',
    tier: 'Silver',
    target: 3,
    category: 'reading',
  },
  {
    id: 'mistake-crusher',
    name: 'Mistake Crusher',
    description: 'Clear 25 previously missed questions in the Spaced-Repetition Bank.',
    tier: 'Gold',
    target: 25,
    category: 'review',
  },
];

export interface WeeklyQuest {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  rewardXp: number;
  href: string;
}

export function computeWeeklyQuests(stats: {
  chaptersCompletedCount: number;
  highScoreAssessments: number;
  mistakesCleared: number;
}): WeeklyQuest[] {
  return [
    {
      id: 'quest-chapters',
      title: 'Complete 3 Academic Chapters',
      description: 'Finish Section 1 reading checkpoints across any subject.',
      target: 3,
      current: Math.min(3, stats.chaptersCompletedCount),
      rewardXp: 120,
      href: '/explore',
    },
    {
      id: 'quest-mastery',
      title: 'Score 80%+ on 2 Summative Assessments',
      description: 'Verify concept mastery in Exam Mode.',
      target: 2,
      current: Math.min(2, stats.highScoreAssessments),
      rewardXp: 150,
      href: '/explore',
    },
    {
      id: 'quest-mistakes',
      title: 'Clear 5 Mistake Bank Items',
      description: 'Strengthen retention using SM-2 spaced repetition.',
      target: 5,
      current: Math.min(5, stats.mistakesCleared),
      rewardXp: 100,
      href: '/library/review',
    },
  ];
}
