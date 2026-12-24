import { unstable_cache } from 'next/cache';
import { gunzipSync } from 'node:zlib';
import {
  BookRecordSchema,
  ChapterMetaSchema,
  TaxonomyLangSchema,
  toPublicBookDto,
  toPublicChapterDto,
  type BookManifest,
  type BookRecord,
  type CanonicalChapterPayload,
  type ChapterMeta,
  type MicroBlock,
  type PublicBookDto,
  type PublicChapterDto,
  type RedirectRecord,
  type SummativeQuestion,
  type TaxonomyLang,
} from '../contract/types';
import { hashRedirectPath } from '../contract/hashRedirectPath';
import {
  firebaseConfig,
  getFirestoreRestBaseUrl,
  getStorageObjectUrl,
} from '../firebase/config';
import { normalizeChapterPayload } from '../reader/normalizeChapter';

const KNOWN_TAXONOMY_LANGS = ['en', 'hi', 'ar'];

// Convert Firestore REST field values into plain JS values
function decodeFirestoreValue(val: Record<string, unknown>): unknown {
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return String(val.timestampValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    const arr = (val.arrayValue as { values?: Record<string, unknown>[] })?.values || [];
    return arr.map(decodeFirestoreValue);
  }
  if ('mapValue' in val) {
    const fields =
      (val.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      const decoded = decodeFirestoreValue(v);
      if (decoded !== undefined && decoded !== null) {
        out[k] = decoded;
      }
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDocument(docObj: {
  name?: string;
  fields?: Record<string, Record<string, unknown>>;
}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (docObj.name) {
    const parts = docObj.name.split('/');
    out.id = parts[parts.length - 1];
  }
  if (docObj.fields) {
    for (const [k, v] of Object.entries(docObj.fields)) {
      const decoded = decodeFirestoreValue(v);
      if (decoded !== undefined && decoded !== null) {
        out[k] = decoded;
      }
    }
  }
  return out;
}

/**
 * Queries Firestore via :runQuery with a field equality filter (required by live
 * Firestore security rules that enforce status == 'published' on list queries).
 */
async function runFirestoreQuery(
  parentPath: string,
  collectionId: string,
  fieldPath: string,
  fieldValue: string,
  limitCount = 100
): Promise<Record<string, unknown>[]> {
  try {
    const base = getFirestoreRestBaseUrl();
    const target = parentPath ? `${base}/${parentPath}:runQuery` : `${base}:runQuery`;
    const url = `${target}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId }],
          where: {
            fieldFilter: {
              field: { fieldPath },
              op: 'EQUAL',
              value: { stringValue: fieldValue },
            },
          },
          limit: limitCount,
        },
      }),
      next: { revalidate: 3600, tags: ['books'] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: { name?: string; fields?: Record<string, Record<string, unknown>> };
    }>;
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r) => Boolean(r.document?.fields))
      .map((r) => decodeFirestoreDocument(r.document!));
  } catch {
    return [];
  }
}

async function fetchFirestoreDoc(path: string): Promise<Record<string, unknown> | null> {
  try {
    const url = `${getFirestoreRestBaseUrl()}/${path}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      next: { revalidate: 3600, tags: ['taxonomy'] },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      name?: string;
      fields?: Record<string, Record<string, unknown>>;
    };
    if (!data.fields) return null;
    return decodeFirestoreDocument(data);
  } catch {
    return null;
  }
}

async function fetchStorageJson<T>(storagePath: string): Promise<T | null> {
  try {
    const url = getStorageObjectUrl(storagePath);
    const res = await fetch(url, {
      next: { revalidate: 3600, tags: ['books'] },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // Auto-detect gzipped blobs (magic bytes 0x1f 0x8b)
    const rawText =
      buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b
        ? gunzipSync(buf).toString('utf8')
        : buf.toString('utf8');
    return JSON.parse(rawText) as T;
  } catch {
    return null;
  }
}


async function loadAllBookRecordsUncached(): Promise<BookRecord[]> {
  const [publishedDocs, archivedDocs] = await Promise.all([
    runFirestoreQuery('', 'books', 'status', 'published', 200),
    runFirestoreQuery('', 'books', 'status', 'archived', 100),
  ]);

  const seen = new Set<string>();
  const liveBooks: BookRecord[] = [];
  for (const d of [...publishedDocs, ...archivedDocs]) {
    const id = String(d.id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const res = BookRecordSchema.safeParse(d);
    if (res.success && (res.data.status === 'published' || res.data.status === 'archived')) {
      liveBooks.push(res.data);
    }
  }
  return liveBooks;
}

const getAllBookRecordsCached = unstable_cache(
  loadAllBookRecordsUncached,
  ['graspo1-live-books-v1'],
  { tags: ['books'], revalidate: 3600 }
);

async function loadTaxonomiesUncached(): Promise<TaxonomyLang[]> {
  const books = await getAllBookRecordsCached();
  const langCodes = Array.from(
    new Set([...KNOWN_TAXONOMY_LANGS, ...books.map((b) => b.language).filter(Boolean)])
  );

  const docs = await Promise.all(langCodes.map((code) => fetchFirestoreDoc(`taxonomies/${code}`)));
  const parsed: TaxonomyLang[] = [];
  for (const d of docs) {
    if (!d) continue;
    const langCode = String(d.langCode || d.code || d.id || 'en');
    const normalized = {
      ...d,
      langCode,
      name: String(d.name || d.label || langCode.toUpperCase()),
      nativeName: String(d.nativeName || d.name || langCode.toUpperCase()),
    };
    const res = TaxonomyLangSchema.safeParse(normalized);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

export const getTaxonomies = unstable_cache(
  loadTaxonomiesUncached,
  ['graspo1-live-taxonomies-v1'],
  { tags: ['taxonomy'], revalidate: 3600 }
);

export async function getPublishedBooks(): Promise<PublicBookDto[]> {
  const records = await getAllBookRecordsCached();
  return records.filter((b) => b.status === 'published').map(toPublicBookDto);
}

export async function getBookRecordBySlug(
  slug: string
): Promise<{
  status: 'published' | 'archived' | 'missing';
  book: PublicBookDto | null;
  raw: BookRecord | null;
}> {
  const records = await getAllBookRecordsCached();
  const match = records.find((b) => b.slug === slug);
  if (!match) {
    return { status: 'missing', book: null, raw: null };
  }
  if (match.status === 'archived') {
    return { status: 'archived', book: toPublicBookDto(match), raw: match };
  }
  return { status: 'published', book: toPublicBookDto(match), raw: match };
}

export async function lookupRedirect(pathname: string): Promise<RedirectRecord | null> {
  const rdHash = hashRedirectPath(pathname);
  const live = await fetchFirestoreDoc(`redirects/${rdHash}`);
  if (live && typeof live.toPath === 'string') {
    return {
      fromPath: String(live.fromPath || pathname),
      toPath: live.toPath,
      code: Number(live.code || 301),
    };
  }
  return null;
}

export async function getBookChapters(
  bookId: string,
  bookSlug: string,
  manifestPath?: string
): Promise<PublicChapterDto[]> {
  // 1. Try Firebase Storage manifest if present
  if (manifestPath) {
    const manifest = await fetchStorageJson<BookManifest>(manifestPath);
    if (manifest && Array.isArray(manifest.chapters) && manifest.chapters.length > 0) {
      const parsedFromManifest: ChapterMeta[] = [];
      for (const rawCh of manifest.chapters) {
        const paddedNum = String(
          rawCh.paddedNum || rawCh.id || String(rawCh.chapterNumber || 1).padStart(3, '0')
        ).padStart(3, '0');
        const res = ChapterMetaSchema.safeParse({
          ...rawCh,
          id: String(rawCh.id || paddedNum),
          paddedNum,
          slug: String(rawCh.slug || rawCh.chapterSlug || `chapter-${paddedNum}`),
        });
        if (res.success) parsedFromManifest.push(res.data);
      }
      if (parsedFromManifest.length > 0) {
        return parsedFromManifest
          .sort((a, b) => a.paddedNum.localeCompare(b.paddedNum))
          .map((c) => toPublicChapterDto(c, bookSlug));
      }
    }
  }

  // 2. Query Firestore subcollection /books/{bookId}/chapters filtered by status == 'published'
  const docs = await runFirestoreQuery(
    `books/${bookId}`,
    'chapters',
    'status',
    'published',
    200
  );
  const liveChapters: ChapterMeta[] = [];
  for (const d of docs) {
    const paddedNum = String(
      d.paddedNum || d.id || String(d.chapterNumber || 1).padStart(3, '0')
    ).padStart(3, '0');
    const res = ChapterMetaSchema.safeParse({
      ...d,
      id: String(d.id || paddedNum),
      paddedNum,
    });
    if (res.success) liveChapters.push(res.data);
  }

  return liveChapters
    .sort((a, b) => a.paddedNum.localeCompare(b.paddedNum))
    .map((c) => toPublicChapterDto(c, bookSlug));
}

export async function getChapterPayload(
  bookSlug: string,
  chapterSlugParam: string
): Promise<{
  book: PublicBookDto;
  chapter: PublicChapterDto;
  chapters: PublicChapterDto[];
  payload: CanonicalChapterPayload;
} | null> {
  const { status, book, raw } = await getBookRecordBySlug(bookSlug);
  if (status !== 'published' || !book || !raw) return null;

  const chapters = await getBookChapters(book.id, book.slug, raw.manifestPath || book.manifestPath);
  const match = chapters.find(
    (c) =>
      c.fullSlug === chapterSlugParam ||
      c.slug === chapterSlugParam ||
      c.paddedNum === chapterSlugParam
  );
  if (!match) return null;

  // Resolve blobPath from chapter metadata or Firestore chapter doc
  let blobPath = match.blobPath;
  if (!blobPath) {
    const liveChapterDoc = await fetchFirestoreDoc(`books/${book.id}/chapters/${match.paddedNum}`);
    if (typeof liveChapterDoc?.blobPath === 'string' && liveChapterDoc.blobPath) {
      blobPath = liveChapterDoc.blobPath;
    }
  }
  if (!blobPath) {
    blobPath = `cdn/v1/chapters/${book.id}/ch-${match.paddedNum}-v${book.manifestVersion}.json`;
  }

  const rawPayload = await fetchStorageJson<Record<string, unknown>>(blobPath);
  const normalizedChapter = rawPayload
    ? normalizeChapterPayload(rawPayload, `${book.id}_${match.paddedNum}`)
    : null;

  const normalizedBlocks = normalizedChapter?.blocks || [];
  const normalizedQuestions = normalizedChapter?.questions || [];

  const blocks: MicroBlock[] = normalizedBlocks.map((b) => ({
    id: b.id,
    kind: b.k,
    text: b.t,
    title: b.sub,
    subtitle: b.sub,
    caption: b.c,
    pairs: b.pairs,
    items: b.items,
    headers: b.headers,
    rows: b.rows,
    lang: b.lang,
    svg: b.k === 'svg' ? b.t : undefined,
    html: b.k === 'html5' ? b.t : undefined,
    height: b.height,
    leftTitle: b.leftTitle,
    rightTitle: b.rightTitle,
    chart: b.chart,
    plot: b.plot,
    geo: b.geo,
    mcq: b.mcq,
    unknown: b.unknown,
    rawFallback: b.rawFallback,
  }));

  const questions: SummativeQuestion[] = normalizedQuestions.map((q) => ({
    id: q.id,
    prompt: q.stim
      .map((s) => s.t || s.sub || '')
      .filter(Boolean)
      .join('\n\n'),
    options: q.opts,
    a: q.a,
    topic: q.topic || 'Concept Check',
    diff: q.diff || 'medium',
    stimBlocks: q.stim.map((s) => ({
      id: s.id,
      kind: s.k,
      text: s.t,
      title: s.sub,
      caption: s.c,
    })),
    expBlocks: q.expBlocks.map((s) => ({
      id: s.id,
      kind: s.k,
      text: s.t,
      title: s.sub,
      caption: s.c,
    })),
  }));

  return {
    book,
    chapter: match,
    chapters,
    payload: {
      schemaVersion: Number(rawPayload?.schemaVersion || 2),
      bookId: book.id,
      bookSlug: book.slug,
      paddedNum: match.paddedNum,
      chapterSlug: match.slug,
      title: String(rawPayload?.title || normalizedChapter?.title || match.title),
      summary: String(rawPayload?.summary || normalizedChapter?.summary || match.summary),
      estReadMins: Number(rawPayload?.estReadMins || normalizedChapter?.estReadMins || match.estReadMins),
      features: Array.isArray(rawPayload?.features)
        ? rawPayload.features.map(String)
        : match.features,
      blocks,
      questions,
      normalizedBlocks,
      normalizedQuestions,
      updatedAt: String(rawPayload?.updatedAt || match.updatedAt),
    },
  };
}

export async function getRelatedBooks(
  currentBook: PublicBookDto,
  max = 6
): Promise<PublicBookDto[]> {
  const all = await getPublishedBooks();
  const others = all.filter((b) => b.slug !== currentBook.slug);
  others.sort((a, b) => {
    const scoreA =
      (a.categorySlug === currentBook.categorySlug ? 2 : 0) +
      (a.language === currentBook.language ? 1 : 0);
    const scoreB =
      (b.categorySlug === currentBook.categorySlug ? 2 : 0) +
      (b.language === currentBook.language ? 1 : 0);
    return scoreB - scoreA;
  });
  return others.slice(0, max);
}

export async function getAuthorWithBooks(authorSlug: string) {
  const books = await getPublishedBooks();
  const authored = books.filter((b) => b.authorSlug === authorSlug);
  if (authored.length === 0) return null;
  const first = authored[0];
  return {
    name: first.author,
    slug: first.authorSlug,
    bio:
      first.authorBio ||
      `${first.author} is an academic author publishing interactive digital textbooks on MegaRead.`,
    books: authored,
    totalChapters: authored.reduce((s, b) => s + b.chapterCount, 0),
    totalQuestions: authored.reduce((s, b) => s + b.totalQuestions, 0),
    languages: Array.from(new Set(authored.map((b) => b.language))),
  };
}
