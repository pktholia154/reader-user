import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

const RevalidatePayloadSchema = z.object({
  event: z.enum(['book.published', 'chapter.published', 'taxonomy.updated', 'redirect.updated']),
  bookSlug: z.string().max(160).optional(),
  chapterPath: z.string().max(260).optional(),
  lang: z.string().max(12).optional(),
  categorySlug: z.string().max(120).optional(),
  subcategorySlug: z.string().max(120).optional(),
  redirectFrom: z.string().max(260).optional(),
});

function verifySignature(rawBody: string, headerSig: string, secret: string): boolean {
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const cleanHeader = headerSig.replace(/^sha256=/i, '').trim();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(cleanHeader, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: 'REVALIDATE_WEBHOOK_SECRET is not configured on the server.' },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const sig = req.headers.get('x-megaread-signature') || '';
  if (!sig || !verifySignature(rawBody, sig, secret)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body.' }, { status: 400 });
  }

  const parsed = RevalidatePayloadSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid webhook payload schema.' }, { status: 400 });
  }

  const { bookSlug, chapterPath, lang, categorySlug, subcategorySlug } = parsed.data;
  const purgedTags: string[] = [];

  revalidateTag('books');
  revalidateTag('taxonomy');
  purgedTags.push('books', 'taxonomy');

  if (lang) {
    revalidateTag(`taxonomy:${lang}`);
    revalidatePath(`/subjects/${lang}`);
    purgedTags.push(`taxonomy:${lang}`);
  }
  if (lang && categorySlug) {
    revalidatePath(`/subjects/${lang}/${categorySlug}`);
  }
  if (lang && categorySlug && subcategorySlug) {
    revalidatePath(`/subjects/${lang}/${categorySlug}/${subcategorySlug}`);
  }
  if (bookSlug) {
    revalidateTag(`book:${bookSlug}`);
    revalidatePath(`/books/${bookSlug}`);
    purgedTags.push(`book:${bookSlug}`);
  }
  if (chapterPath && chapterPath.startsWith('/books/')) {
    revalidatePath(chapterPath);
  }
  revalidatePath('/');
  revalidatePath('/explore');
  revalidatePath('/sitemap.xml');

  return NextResponse.json(
    { ok: true, revalidated: true, purgedTags },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
