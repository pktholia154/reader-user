import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getChapterPayload } from '@/lib/data/catalog-service';
import { scoreSummativeAttempt } from '@/lib/core/gamification';

const SubmitAttemptSchema = z.object({
  bookSlug: z.string().min(1).max(160),
  paddedNum: z.string().regex(/^\d{3}$/),
  answers: z.record(z.string(), z.number().int().min(0).max(10)),
  streakDays: z.number().int().min(0).max(3650).default(0),
  isFirstPerfect: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubmitAttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid assessment submission payload.' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const { bookSlug, paddedNum, answers, streakDays, isFirstPerfect } = parsed.data;
    const resolved = await getChapterPayload(bookSlug, paddedNum);
    if (!resolved) {
      return NextResponse.json(
        { error: 'Chapter assessment not found.' },
        { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    const result = scoreSummativeAttempt(
      resolved.payload.questions,
      answers,
      streakDays,
      isFirstPerfect
    );

    return NextResponse.json(
      { ok: true, result },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'Could not process assessment submission.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
