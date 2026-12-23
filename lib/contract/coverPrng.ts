/**
 * Deterministic seeded PRNG (cyrb128 + sfc32) and subject-coded geometric cover
 * descriptor for MegaRead's Zero-Raster 1:1 Square Book Cover engine.
 * Seeded strictly from `${slug}:${categorySlug}:${language}` for permanent visual
 * identity across SSR, Book Details, Catalog Cards, and Certificates (CLS = 0).
 */

export function cyrb128(seed: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [
    (h1 ^ h2 ^ h3 ^ h4) >>> 0,
    (h2 ^ h1) >>> 0,
    (h3 ^ h1) >>> 0,
    (h4 ^ h1) >>> 0,
  ];
}

export function sfc32(a: number, b: number, c: number, d: number): () => number {
  let _a = a >>> 0;
  let _b = b >>> 0;
  let _c = c >>> 0;
  let _d = d >>> 0;
  return () => {
    const t = (_a + _b) | 0;
    _a = _b ^ (_b >>> 9);
    _b = (_c + (_c << 3)) | 0;
    _c = (_c << 21) | (_c >>> 11);
    _d = (_d + 1) | 0;
    const out = (t + _d) | 0;
    _c = (_c + out) | 0;
    return (out >>> 0) / 4294967296;
  };
}

export type CoverMotifFamily =
  | 'physics'
  | 'cs'
  | 'mathematics'
  | 'chemistry'
  | 'humanities';

export interface CoverPaletteSpec {
  family: CoverMotifFamily;
  bgTone: string;
  surfaceTone: string;
  strokePrimary: string;
  strokeSecondary: string;
  inkPrimary: string;
  inkMuted: string;
  accentRule: string;
}

const PALETTES: Record<CoverMotifFamily, CoverPaletteSpec> = {
  physics: {
    family: 'physics',
    bgTone: 'var(--mr-cover-physics-bg)',
    surfaceTone: 'var(--mr-cover-physics-surface)',
    strokePrimary: 'var(--mr-cover-physics-stroke)',
    strokeSecondary: 'var(--mr-cover-physics-muted)',
    inkPrimary: 'var(--mr-cover-ink)',
    inkMuted: 'var(--mr-cover-ink-muted)',
    accentRule: 'var(--mr-cover-physics-accent)',
  },
  cs: {
    family: 'cs',
    bgTone: 'var(--mr-cover-cs-bg)',
    surfaceTone: 'var(--mr-cover-cs-surface)',
    strokePrimary: 'var(--mr-cover-cs-stroke)',
    strokeSecondary: 'var(--mr-cover-cs-muted)',
    inkPrimary: 'var(--mr-cover-ink)',
    inkMuted: 'var(--mr-cover-ink-muted)',
    accentRule: 'var(--mr-cover-cs-accent)',
  },
  mathematics: {
    family: 'mathematics',
    bgTone: 'var(--mr-cover-math-bg)',
    surfaceTone: 'var(--mr-cover-math-surface)',
    strokePrimary: 'var(--mr-cover-math-stroke)',
    strokeSecondary: 'var(--mr-cover-math-muted)',
    inkPrimary: 'var(--mr-cover-ink)',
    inkMuted: 'var(--mr-cover-ink-muted)',
    accentRule: 'var(--mr-cover-math-accent)',
  },
  chemistry: {
    family: 'chemistry',
    bgTone: 'var(--mr-cover-chem-bg)',
    surfaceTone: 'var(--mr-cover-chem-surface)',
    strokePrimary: 'var(--mr-cover-chem-stroke)',
    strokeSecondary: 'var(--mr-cover-chem-muted)',
    inkPrimary: 'var(--mr-cover-ink)',
    inkMuted: 'var(--mr-cover-ink-muted)',
    accentRule: 'var(--mr-cover-chem-accent)',
  },
  humanities: {
    family: 'humanities',
    bgTone: 'var(--mr-cover-hum-bg)',
    surfaceTone: 'var(--mr-cover-hum-surface)',
    strokePrimary: 'var(--mr-cover-hum-stroke)',
    strokeSecondary: 'var(--mr-cover-hum-muted)',
    inkPrimary: 'var(--mr-cover-ink)',
    inkMuted: 'var(--mr-cover-ink-muted)',
    accentRule: 'var(--mr-cover-hum-accent)',
  },
};

export function resolveMotifFamily(categorySlug: string): CoverMotifFamily {
  const c = categorySlug.toLowerCase();
  if (/(phys|mech|astro|optic|quantum|thermo|elec)/.test(c)) return 'physics';
  if (/(math|calc|algebra|geom|stat|prob|analy|number)/.test(c)) return 'mathematics';
  if (/(^|[-_])(cs|ai)($|[-_])|comp|algor|soft|eng|data|system|code/.test(c)) return 'cs';
  if (/(chem|bio|med|life|earth|eco|molec|neuro|sci)/.test(c)) return 'chemistry';
  return 'humanities';
}

export interface CoverGeometry {
  seedKey: string;
  palette: CoverPaletteSpec;
  rotationDeg: number;
  ringCount: number;
  freqA: number;
  freqB: number;
  phaseShift: number;
  gridCols: number;
  accentOffset: number;
  nodes: Array<{ cx: number; cy: number; r: number }>;
  lissajousPath: string;
  wavePaths: string[];
}

export function generateCoverGeometry(
  slug: string,
  categorySlug: string,
  language: string
): CoverGeometry {
  const seedKey = `${slug}:${categorySlug}:${language}`;
  const [a, b, c, d] = cyrb128(seedKey);
  const rand = sfc32(a, b, c, d);
  const family = resolveMotifFamily(categorySlug);
  const palette = PALETTES[family];

  const rotationDeg = Math.round(rand() * 50 - 25);
  const ringCount = 3 + Math.floor(rand() * 3);
  const freqA = 2 + Math.floor(rand() * 3);
  const freqB = 3 + Math.floor(rand() * 3);
  const phaseShift = rand() * Math.PI;
  const gridCols = 4 + Math.floor(rand() * 3);
  const accentOffset = Math.round(28 + rand() * 36);

  // Deterministic node cluster for CS/Chemistry/Physics accents
  const nodes: Array<{ cx: number; cy: number; r: number }> = [];
  for (let i = 0; i < 7; i++) {
    nodes.push({
      cx: Math.round(210 + rand() * 145),
      cy: Math.round(45 + rand() * 145),
      r: Math.round(3 + rand() * 5),
    });
  }

  // Parametric Lissajous SVG path (for mathematics & physics)
  const pts: string[] = [];
  const steps = 72;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 290 + 74 * Math.sin(freqA * t + phaseShift);
    const y = 116 + 74 * Math.sin(freqB * t);
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const lissajousPath = pts.join(' ');

  // Harmonic wave arcs
  const wavePaths: string[] = [];
  for (let w = 0; w < 4; w++) {
    const baseY = 58 + w * 28;
    const amp = 14 + w * 4;
    const wPts: string[] = [];
    for (let s = 0; s <= 24; s++) {
      const px = 175 + (s / 24) * 205;
      const py = baseY + Math.sin((s / 24) * Math.PI * 2 + phaseShift + w * 0.55) * amp;
      wPts.push(`${s === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    wavePaths.push(wPts.join(' '));
  }

  return {
    seedKey,
    palette,
    rotationDeg,
    ringCount,
    freqA,
    freqB,
    phaseShift,
    gridCols,
    accentOffset,
    nodes,
    lissajousPath,
    wavePaths,
  };
}
