import test from 'node:test';
import assert from 'node:assert/strict';
import { hashRedirectPath, normalizeRedirectPath } from '../contract/hashRedirectPath';
import { compilePlotExpression, samplePlotCurve } from '../contract/mathPlotEval';
import { generateCoverGeometry } from '../contract/coverPrng';
import {
  xpForLevel,
  calculateLevelAndRank,
  calculateStreakMultiplier,
  scoreSummativeAttempt,
  sm2NextSchedule,
  generateUuidV7,
  sanitizeDeepLinkPath,
} from './gamification';
import type { SummativeQuestion } from '../contract/types';

test('hashRedirectPath normalizes slashes and casing deterministically', () => {
  assert.equal(normalizeRedirectPath('/Books/Physics//'), '/books/physics');
  assert.equal(normalizeRedirectPath('books/physics?utm_source=x'), '/books/physics');
  const h1 = hashRedirectPath('/books/classical-mechanics/');
  const h2 = hashRedirectPath('/BOOKS/classical-mechanics?ref=nav');
  assert.equal(h1, h2);
  assert.match(h1, /^rd_[0-9a-f]{16}$/);
});

test('compilePlotExpression evaluates mathematical functions safely without eval', () => {
  const fn1 = compilePlotExpression('sin(x) + 0.5 * cos(2*x)');
  assert.ok(Math.abs(fn1(0) - 0.5) < 1e-9);

  const fn2 = compilePlotExpression('x^2 - 3x + 2');
  assert.equal(fn2(1), 0);
  assert.equal(fn2(2), 0);
  assert.equal(fn2(4), 6);

  const fn3 = compilePlotExpression('exp(-x^2)');
  assert.ok(Math.abs(fn3(0) - 1) < 1e-9);

  assert.throws(() => compilePlotExpression('process.exit(1)'));
  assert.throws(() => compilePlotExpression('alert(1)'));

  const pts = samplePlotCurve('sin(x)', -Math.PI, Math.PI, 40);
  assert.equal(pts.length, 40);
});

test('generateCoverGeometry is 100% deterministic for identical seeds', () => {
  const g1 = generateCoverGeometry('classical-mechanics-foundations', 'physics', 'en');
  const g2 = generateCoverGeometry('classical-mechanics-foundations', 'physics', 'en');
  const g3 = generateCoverGeometry('linear-algebra-primer', 'mathematics', 'en');
  assert.deepEqual(g1, g2);
  assert.notEqual(g1.lissajousPath, g3.lissajousPath);
  assert.equal(g1.palette.family, 'physics');
  assert.equal(g3.palette.family, 'mathematics');
});

test('gamification XP curve, rank ladder, and streak multipliers follow spec', () => {
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 150);
  assert.equal(calculateLevelAndRank(0).rankTier, 'Initiate');
  assert.equal(calculateLevelAndRank(2500).rankTier, 'Apprentice');
  assert.equal(calculateStreakMultiplier(1), 1.0);
  assert.equal(calculateStreakMultiplier(3), 1.1);
  assert.equal(calculateStreakMultiplier(7), 1.25);
  assert.equal(calculateStreakMultiplier(30), 1.5);
});

test('scoreSummativeAttempt computes exact accuracy, mastery bonuses, and missed items', () => {
  const questions: SummativeQuestion[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `q${idx + 1}`,
    prompt: `Question ${idx + 1}`,
    options: ['A', 'B', 'C', 'D'],
    a: 1,
    topic: idx < 5 ? 'Kinematics' : 'Energy',
    diff: 'medium',
    expBlocks: [{ kind: 'p', text: 'Explanation' }],
  }));

  const perfectAnswers: Record<string, number> = {};
  for (const q of questions) perfectAnswers[q.id] = 1;

  const perfect = scoreSummativeAttempt(questions, perfectAnswers, 7, true);
  assert.equal(perfect.accuracyPct, 100);
  assert.equal(perfect.baseXp, 100);
  assert.equal(perfect.masteryBonusXp, 40);
  assert.equal(perfect.perfectBonusXp, 75);
  assert.equal(perfect.streakMultiplier, 1.25);
  assert.equal(perfect.totalXpAwarded, Math.round(215 * 1.25));
  assert.equal(perfect.missedQuestionIds.length, 0);

  const partial = scoreSummativeAttempt(questions, { q1: 1, q2: 0 }, 0, false);
  assert.equal(partial.correctCount, 1);
  assert.equal(partial.missedQuestionIds.length, 9);
});

test('sm2NextSchedule advances passing intervals and resets failing cards', () => {
  const firstPass = sm2NextSchedule({ easeFactor: 2.5, intervalDays: 1, consecutiveCorrect: 0 }, 4);
  assert.equal(firstPass.consecutiveCorrect, 1);
  assert.equal(firstPass.intervalDays, 1);
  assert.equal(firstPass.clearedXp, 15);

  const secondPass = sm2NextSchedule(firstPass, 5);
  assert.equal(secondPass.consecutiveCorrect, 2);
  assert.equal(secondPass.intervalDays, 6);

  const fail = sm2NextSchedule(secondPass, 1);
  assert.equal(fail.consecutiveCorrect, 0);
  assert.equal(fail.intervalDays, 1);
  assert.equal(fail.clearedXp, 0);
});

test('generateUuidV7 produces valid RFC v7 UUID and sanitizeDeepLinkPath enforces allowlist', () => {
  const id = generateUuidV7();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  assert.equal(sanitizeDeepLinkPath('/books/classical-mechanics/001-newtonian'), '/books/classical-mechanics/001-newtonian');
  assert.equal(sanitizeDeepLinkPath('/subjects/ar/physics'), '/subjects/ar/physics');
  assert.equal(sanitizeDeepLinkPath('/api/v1/admin'), null);
  assert.equal(sanitizeDeepLinkPath('/books/../etc/passwd'), null);
  assert.equal(sanitizeDeepLinkPath('javascript:alert(1)'), null);
});
