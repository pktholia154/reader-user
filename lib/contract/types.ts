import { z } from 'zod';

export type TextDirection = 'ltr' | 'rtl';
export type ThemeMode = 'light' | 'sepia' | 'dark';
export type FontChoice = 'serif' | 'sans' | 'dyslexic';
export type ChapterFeature =
  | 'math'
  | 'plot'
  | 'svg'
  | 'chart'
  | 'geo'
  | 'html5'
  | 'code'
  | 'flashcard'
  | 'mcq'
  | 'mermaid';

export function cleanCmsText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || /^(nil|null|undefined|n\/a)$/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export const TaxonomySubcategorySchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    seoDesc: z.string().default(''),
    bookCount: z.number().int().nonnegative().default(0),
  })
  .passthrough();

export const TaxonomyCategorySchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    name: z.string(),
    seoDesc: z.string().default(''),
    bookCount: z.number().int().nonnegative().default(0),
    subcategories: z.array(TaxonomySubcategorySchema).default([]),
  })
  .passthrough();

export const TaxonomyLangSchema = z
  .object({
    langCode: z.string(),
    name: z.string(),
    nativeName: z.string().default(''),
    dir: z.enum(['ltr', 'rtl']).default('ltr'),
    seoDesc: z.string().default(''),
    categories: z.array(TaxonomyCategorySchema).default([]),
  })
  .passthrough();

export type TaxonomySubcategory = z.infer<typeof TaxonomySubcategorySchema>;
export type TaxonomyCategory = z.infer<typeof TaxonomyCategorySchema>;
export type TaxonomyLang = z.infer<typeof TaxonomyLangSchema>;

const BookStatsSchema = z
  .object({
    totalWords: z.number().nonnegative().optional(),
    chapterCount: z.number().nonnegative().optional(),
    totalQuestions: z.number().nonnegative().optional(),
    estTotalMins: z.number().nonnegative().optional(),
  })
  .passthrough();

export const BookRecordSchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    canonicalPath: z.string().optional(),
    title: z.string(),
    subtitle: z.string().default(''),
    author: z.string(),
    authorSlug: z.string().default('editorial-board'),
    authorBio: z.string().default(''),
    language: z.string().default('en'),
    dir: z.enum(['ltr', 'rtl']).default('ltr'),
    categoryId: z.string().default('general'),
    categorySlug: z.string().default('general'),
    categoryName: z.string().default('General'),
    subcategoryId: z.string().default(''),
    subcategorySlug: z.string().default(''),
    subcategoryName: z.string().default(''),
    shortDescription: z.string().default(''),
    fullDescription: z.string().default(''),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    searchKeywords: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    features: z.array(z.string()).default([]),
    status: z.enum(['draft', 'published', 'archived']).default('published'),
    totalWords: z.number().nonnegative().default(0),
    chapterCount: z.number().nonnegative().default(0),
    totalQuestions: z.number().nonnegative().default(0),
    estTotalMins: z.number().nonnegative().default(0),
    stats: BookStatsSchema.optional(),
    manifestVersion: z.number().int().nonnegative().default(0),
    manifestPath: z.string().optional(),
    featured: z.boolean().default(false),
    tier: z.enum(['free', 'pro']).default('free'),
    updatedAt: z.string().default(() => new Date().toISOString()),
    publishedAt: z.string().optional(),
  })
  .passthrough();

export type BookRecord = z.infer<typeof BookRecordSchema>;

export interface PublicBookDto {
  id: string;
  slug: string;
  canonicalPath: string;
  title: string;
  subtitle: string;
  author: string;
  authorSlug: string;
  authorBio: string;
  language: string;
  dir: TextDirection;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  subcategoryId: string;
  subcategorySlug: string;
  subcategoryName: string;
  shortDescription: string;
  fullDescription: string;
  seoTitle?: string;
  seoDescription?: string;
  searchKeywords: string[];
  tags: string[];
  features: string[];
  status: 'published' | 'archived';
  totalWords: number;
  chapterCount: number;
  totalQuestions: number;
  estTotalMins: number;
  manifestVersion: number;
  manifestPath?: string;
  featured: boolean;
  tier: 'free' | 'pro';
  updatedAt: string;
  publishedAt: string;
}

const ChapterStatsSchema = z
  .object({
    wordCount: z.number().nonnegative().optional(),
    blockCount: z.number().nonnegative().optional(),
    questionCount: z.number().nonnegative().optional(),
    estReadMins: z.number().nonnegative().optional(),
  })
  .passthrough();

export const ChapterMetaSchema = z
  .object({
    id: z.string(),
    paddedNum: z.string(),
    chapterNumber: z.number().int().nonnegative().default(1),
    slug: z.string(),
    chapterSlug: z.string().optional(),
    canonicalPath: z.string().optional(),
    title: z.string(),
    summary: z.string().default(''),
    seoSummary: z.string().optional(),
    wordCount: z.number().nonnegative().default(0),
    estReadMins: z.number().nonnegative().default(0),
    questionCount: z.number().nonnegative().default(0),
    stats: ChapterStatsSchema.optional(),
    features: z.array(z.string()).default([]),
    blobPath: z.string().optional(),
    contentHash: z.string().optional(),
    status: z.string().optional(),
    isFreePreview: z.boolean().default(true),
    updatedAt: z.string().default(() => new Date().toISOString()),
    publishedAt: z.string().optional(),
  })
  .passthrough();

export type ChapterMeta = z.infer<typeof ChapterMetaSchema>;

export interface PublicChapterDto {
  id: string;
  paddedNum: string;
  chapterNumber: number;
  slug: string;
  fullSlug: string;
  canonicalPath: string;
  title: string;
  summary: string;
  seoSummary?: string;
  wordCount: number;
  estReadMins: number;
  questionCount: number;
  features: string[];
  blobPath?: string;
  isFreePreview: boolean;
  updatedAt: string;
  publishedAt?: string;
}

export interface MicroBlockPair {
  key: string;
  value: string;
  meta?: string;
}

export interface MicroBlock {
  id?: string;
  kind: string;
  text?: string;
  title?: string;
  subtitle?: string;
  label?: string;
  tex?: string;
  caption?: string;
  author?: string;
  pairs?: MicroBlockPair[];
  items?: Array<
    | string
    | {
        term?: string;
        title?: string;
        body?: string;
        value?: string;
        step?: string;
        label?: string;
        detail?: string;
        year?: string;
      }
  >;
  headers?: string[];
  rows?: string[][];
  code?: string;
  lang?: string;
  svg?: string;
  expr?: string;
  fnLabel?: string;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  series?: Array<{ label: string; value: number; unit?: string }>;
  front?: string;
  back?: string;
  prompt?: string;
  answer?: string;
  html?: string;
  height?: number;
  leftTitle?: string;
  rightTitle?: string;
  leftItems?: string[];
  rightItems?: string[];
  steps?: Array<{ eq: string; note: string }>;
  stats?: Array<{ label: string; value: string; detail?: string }>;
  // Passthrough v2 visual & quiz specs
  chart?: unknown;
  plot?: unknown;
  geo?: unknown;
  mcq?: unknown;
  unknown?: boolean;
  rawFallback?: unknown;
}

export interface SummativeQuestion {
  id: string;
  prompt: string;
  options: string[];
  a: number; // Canonical 0-based answer index
  topic: string;
  diff: 'easy' | 'medium' | 'hard';
  stimBlocks?: MicroBlock[];
  expBlocks: MicroBlock[];
}

export interface CanonicalChapterPayload {
  schemaVersion: number;
  bookId: string;
  bookSlug: string;
  paddedNum: string;
  chapterSlug: string;
  title: string;
  summary: string;
  estReadMins: number;
  features: string[];
  blocks: MicroBlock[];
  questions: SummativeQuestion[];
  normalizedBlocks?: import('../reader/normalizeChapter').NormalizedMicroBlock[];
  normalizedQuestions?: import('../reader/normalizeChapter').NormalizedMcq[];
  updatedAt: string;
}

export interface BookManifest {
  bookId?: string;
  slug?: string;
  manifestVersion?: number;
  updatedAt?: string;
  chapters: Array<Record<string, unknown>>;
}

export interface RedirectRecord {
  fromPath: string;
  toPath: string;
  code: number;
}

export function toPublicBookDto(raw: BookRecord): PublicBookDto {
  const shortDesc = cleanCmsText(raw.shortDescription) || cleanCmsText(raw.seoDescription);
  const fullDesc = cleanCmsText(raw.fullDescription) || shortDesc;
  const totalWords = Math.round(raw.stats?.totalWords ?? raw.totalWords ?? 0);
  const chapterCount = Math.round(raw.stats?.chapterCount ?? raw.chapterCount ?? 0);
  const totalQuestions = Math.round(raw.stats?.totalQuestions ?? raw.totalQuestions ?? 0);
  const estTotalMins = Math.round(raw.stats?.estTotalMins ?? raw.estTotalMins ?? 0);

  return {
    id: raw.id,
    slug: raw.slug,
    canonicalPath: raw.canonicalPath || `/books/${raw.slug}`,
    title: raw.title,
    subtitle: cleanCmsText(raw.subtitle),
    author: raw.author,
    authorSlug: raw.authorSlug || slugifyText(raw.author),
    authorBio: cleanCmsText(raw.authorBio),
    language: raw.language || 'en',
    dir: raw.dir === 'rtl' || raw.language === 'ar' ? 'rtl' : 'ltr',
    categoryId: raw.categoryId || raw.categorySlug || 'general',
    categorySlug: raw.categorySlug || 'general',
    categoryName: raw.categoryName || 'General',
    subcategoryId: cleanCmsText(raw.subcategoryId || raw.subcategorySlug),
    subcategorySlug: cleanCmsText(raw.subcategorySlug),
    subcategoryName: cleanCmsText(raw.subcategoryName),
    shortDescription: shortDesc,
    fullDescription: fullDesc,
    seoTitle: cleanCmsText(raw.seoTitle) || undefined,
    seoDescription: cleanCmsText(raw.seoDescription) || undefined,
    searchKeywords: Array.isArray(raw.searchKeywords) ? raw.searchKeywords : [],
    tags: Array.isArray(raw.tags) ? raw.tags.slice(0, 12) : [],
    features: Array.isArray(raw.features) ? raw.features : [],
    status: raw.status === 'archived' ? 'archived' : 'published',
    totalWords,
    chapterCount,
    totalQuestions,
    estTotalMins,
    manifestVersion: raw.manifestVersion || 1,
    manifestPath: raw.manifestPath,
    featured: Boolean(raw.featured),
    tier: raw.tier === 'pro' ? 'pro' : 'free',
    updatedAt: raw.updatedAt || new Date().toISOString(),
    publishedAt: raw.publishedAt || raw.updatedAt || new Date().toISOString(),
  };
}

export function toPublicChapterDto(raw: ChapterMeta, bookSlug: string): PublicChapterDto {
  const padded = String(raw.paddedNum || String(raw.chapterNumber).padStart(3, '0')).padStart(
    3,
    '0'
  );
  const cleanSlug = (raw.chapterSlug || raw.slug || `chapter-${padded}`).replace(/^\d{3}-/, '');
  const fullSlug = `${padded}-${cleanSlug}`;
  const wordCount = Math.round(raw.stats?.wordCount ?? raw.wordCount ?? 0);
  const estReadMins = Math.max(1, Math.round(raw.stats?.estReadMins ?? raw.estReadMins ?? 10));
  const questionCount = Math.round(raw.stats?.questionCount ?? raw.questionCount ?? 0);
  const summary = cleanCmsText(raw.summary) || cleanCmsText(raw.seoSummary);

  return {
    id: raw.id || padded,
    paddedNum: padded,
    chapterNumber: raw.chapterNumber || parseInt(padded, 10) || 1,
    slug: cleanSlug,
    fullSlug,
    canonicalPath: raw.canonicalPath || `/books/${bookSlug}/${fullSlug}`,
    title: raw.title,
    summary,
    seoSummary: cleanCmsText(raw.seoSummary) || undefined,
    wordCount,
    estReadMins,
    questionCount,
    features: Array.isArray(raw.features) ? raw.features : [],
    blobPath: raw.blobPath,
    isFreePreview: raw.isFreePreview !== false,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    publishedAt: raw.publishedAt,
  };
}

export function slugifyText(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'scholar'
  );
}

// Reader SaaS Workspace types
export interface ReaderBookmark {
  id: string;
  type: 'book' | 'chapter' | 'block';
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  chapterSlug?: string;
  chapterTitle?: string;
  blockId?: string;
  folder: string;
  title: string;
  createdAt: string;
}

export interface ReaderAnnotation {
  id: string;
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  chapterSlug: string;
  chapterTitle: string;
  blockIndex: number;
  quoteText: string;
  noteMarkdown: string;
  colorToken: 'accent' | 'teal' | 'amber';
  createdAt: string;
  updatedAt: string;
}

export interface MistakeBankItem {
  id: string; // `${bookId}_${paddedNum}_${qId}`
  bookId: string;
  bookSlug: string;
  bookTitle: string;
  paddedNum: string;
  chapterSlug: string;
  chapterTitle: string;
  questionId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  diff: 'easy' | 'medium' | 'hard';
  wrongCount: number;
  consecutiveCorrect: number;
  nextReviewAt: string;
  easeFactor: number;
  intervalDays: number;
}

export interface ChapterProgressState {
  key: string; // `${bookId}_${paddedNum}`
  bookId: string;
  bookSlug: string;
  paddedNum: string;
  chapterSlug: string;
  section1Completed: boolean;
  bestScore: number; // 0..100
  attemptsCount: number;
  readSeconds: number;
  lastScrollPct: number;
  completedAt?: string;
  updatedAt: string;
}

export interface ReaderProfileState {
  uid?: string;
  displayName: string;
  alias: string;
  email?: string;
  locale: 'en' | 'hi' | 'ar';
  themePref: ThemeMode;
  fontPref: FontChoice;
  fontScale: number; // 16..24
  measureCh: number; // 58..76
  dailyGoalMins: number;
  xp: number;
  streakCurrent: number;
  streakLongest: number;
  streakLastDate: string;
  freezeTokens: number;
  optInLeaderboard: boolean;
  plan: 'free' | 'pro' | 'institutional';
  chaptersCompleted: Record<string, ChapterProgressState>;
  bookmarks: ReaderBookmark[];
  annotations: ReaderAnnotation[];
  mistakeBank: MistakeBankItem[];
  studyDays: Record<string, number>; // YYYY-MM-DD -> minutes
  mistakesClearedTotal: number;
  languagesRead: string[];
}
