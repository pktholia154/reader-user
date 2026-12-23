import { NextResponse } from 'next/server';
import { getBookRecordBySlug } from '@/lib/data/catalog-service';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTwoLetters(title: string): string {
  const cleaned = title.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  const chars = Array.from(cleaned.replace(/\s+/g, ''));
  return chars.slice(0, 2).join('').toUpperCase() || 'MR';
}

const PALETTES = [
  { bg: '#533cf5', soft: '#3d24dc', fg: '#ffffff' },
  { bg: '#0b9669', soft: '#046c4e', fg: '#ffffff' },
  { bg: '#4b33ee', soft: '#361fd0', fg: '#ffffff' },
  { bg: '#ea580c', soft: '#c2410c', fg: '#ffffff' },
  { bg: '#e11d48', soft: '#a51238', fg: '#ffffff' },
  { bg: '#0284c7', soft: '#0369a1', fg: '#ffffff' },
];

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { book } = await getBookRecordBySlug(slug);
  const title = book?.title || 'MegaRead Digital Textbook';
  const author = book?.author || 'MegaRead Editorial Board';
  const category = book?.categoryName || 'Academic Edition';
  const language = book?.language || 'en';
  const letters = getTwoLetters(title);

  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const palette = PALETTES[hash % PALETTES.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="tileGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg}"/>
      <stop offset="100%" stop-color="${palette.soft}"/>
    </linearGradient>
    <clipPath id="tileClip">
      <rect x="740" y="95" width="380" height="380" rx="4"/>
    </clipPath>
  </defs>
  <rect width="1200" height="630" fill="#fafafc"/>
  <rect x="740" y="95" width="380" height="380" rx="4" fill="url(#tileGrad)"/>
  <g clip-path="url(#tileClip)">
    <line x1="866" y1="95" x2="866" y2="475" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
    <line x1="993" y1="95" x2="993" y2="475" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
    <line x1="740" y1="221" x2="1120" y2="221" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
    <line x1="740" y1="348" x2="1120" y2="348" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
    <circle cx="1075" cy="145" r="105" fill="#ffffff" opacity="0.16"/>
  </g>
  <rect x="741" y="96" width="378" height="378" rx="4" fill="none" stroke="#000000" stroke-opacity="0.14" stroke-width="3"/>
  <text x="930" y="335" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="168" font-weight="800" fill="${palette.fg}" letter-spacing="-6">${escapeXml(letters)}</text>
  <text x="72" y="130" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="700" fill="${palette.bg}">${escapeXml(category.toUpperCase())}</text>
  <text x="72" y="235" font-family="system-ui,-apple-system,sans-serif" font-size="48" font-weight="700" fill="#0f172a">${escapeXml(title.slice(0, 28))}</text>
  ${title.length > 28 ? `<text x="72" y="298" font-family="system-ui,-apple-system,sans-serif" font-size="48" font-weight="700" fill="#0f172a">${escapeXml(title.slice(28, 56))}</text>` : ''}
  <text x="72" y="376" font-family="system-ui,-apple-system,sans-serif" font-size="26" fill="#475569">${escapeXml(author)}</text>
  <line x1="72" y1="510" x2="1128" y2="510" stroke="#e2e8f0" stroke-width="1.5"/>
  <text x="72" y="558" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="600" fill="#64748b">MEGAREAD · ${book?.chapterCount || 1} CH · ${book?.totalQuestions || 10} MCQS · ${language.toUpperCase()}</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
