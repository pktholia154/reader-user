import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const SyncProgressSchema = z.object({
  schemaVersion: z.number().int().min(1).max(10).default(2),
  bookId: z.string().min(1).max(120),
  paddedNum: z.string().regex(/^\d{3}$/),
  lastScrollPct: z.number().min(0).max(100),
  readSeconds: z.number().int().min(0).max(86400),
});

const seenKeys = new Map<string, number>();

export async function POST(req: NextRequest) {
  const idempotencyKey = req.headers.get('idempotency-key') || '';
  if (idempotencyKey && seenKeys.has(idempotencyKey)) {
    return NextResponse.json(
      { ok: true, deduplicated: true, idempotencyKey },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  try {
    const body = await req.json();
    const parsed = SyncProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid progress sync payload.' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    if (idempotencyKey) {
      seenKeys.set(idempotencyKey, Date.now());
      if (seenKeys.size > 500) {
        const firstKey = seenKeys.keys().next().value;
        if (firstKey) seenKeys.delete(firstKey);
      }
    }

    return NextResponse.json(
      {
        ok: true,
        deduplicated: false,
        idempotencyKey: idempotencyKey || null,
        mergedScrollPct: parsed.data.lastScrollPct,
        syncedAt: new Date().toISOString(),
      },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return NextResponse.json(
      { error: 'Progress sync failed.' },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
