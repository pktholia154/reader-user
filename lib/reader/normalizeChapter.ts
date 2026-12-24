/**
 * MegaRead v2 Chapter Normalization Pipeline
 * Pure, zero-dependency, defensive normalizer turning both canonical v2 blobs
 * and raw Prompt Master payloads (with `d[]`, `p`, stringified JSON, legacy MCQs,
 * and nested root sections) into a uniform typed representation.
 */

export const MICROBLOCK_KINDS = [
  // Typography
  'h1', 'h2', 'h3', 'lead', 'p', 'para', 'quote',
  // Callouts
  'callout', 'note', 'def', 'definition', 'theorem', 'example',
  'case_study', 'tip', 'exam_trap', 'warn', 'warning', 'activity',
  // Math / Code
  'formula', 'math', 'code', 'diff',
  // Lists & Tree
  'ul', 'list', 'ol', 'olist', 'steps', 'leadin', 'oleadin', 'tree',
  // Structured Pairs
  'kv', 'timeline', 'flow', 'derivation', 'dialogue', 'compare',
  'parallel', 'quadrant', 'stats',
  // Table
  'table',
  // Self-Check / Quiz
  'reveal', 'flashcard', 'accordion', 'mcq',
  // Visuals & Interactive
  'svg', 'mermaid', 'smiles', 'abc', 'chart', 'plot', 'geo', 'html5',
] as const;

export type MicroBlockKind = (typeof MICROBLOCK_KINDS)[number];

export const MICROBLOCK_KIND_SET = new Set<string>(MICROBLOCK_KINDS);

export const CALLOUT_KINDS = new Set<string>([
  'callout', 'note', 'def', 'definition', 'theorem', 'example',
  'case_study', 'tip', 'exam_trap', 'warn', 'warning', 'activity',
]);

export const LIST_KINDS = new Set<string>([
  'ul', 'list', 'ol', 'olist', 'steps', 'tree',
]);

export const PAIR_COLON_KINDS = new Set<string>([
  'leadin', 'oleadin', 'flow', 'timeline', 'derivation',
  'dialogue', 'quadrant', 'stats', 'reveal', 'kv', 'flashcard', 'accordion',
]);

export const COMPARE_KINDS = new Set<string>(['compare', 'parallel']);

export const RAW_TEXT_VISUAL_KINDS = new Set<string>([
  'svg', 'mermaid', 'smiles', 'abc', 'html5',
]);

export const JSON_VISUAL_KINDS = new Set<string>(['chart', 'plot', 'geo']);

export interface NormalizedPair {
  key: string;
  value: string;
  meta?: string;
}

export interface NormalizedChartSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface NormalizedChartSpec {
  type: 'bar' | 'hist' | 'line' | 'area' | 'scatter' | 'pie' | 'radar';
  labels: string[];
  series: NormalizedChartSeries[];
  xLabel?: string;
  yLabel?: string;
  unit?: string;
  raw?: unknown;
}

export interface NormalizedPlotCurve {
  expr: string;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface NormalizedPlotPointMarker {
  x: number;
  y: number;
  label?: string;
}

export interface NormalizedPlotSpec {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curves: NormalizedPlotCurve[];
  points?: NormalizedPlotPointMarker[];
  xLabel?: string;
  yLabel?: string;
  raw?: unknown;
}

export interface NormalizedGeoMarker {
  name?: string;
  label?: string;
  lat?: number;
  lon?: number;
  lng?: number;
  x?: number;
  y?: number;
  color?: string;
  note?: string;
}

export interface NormalizedGeoRoute {
  from?: [number, number];
  to?: [number, number];
  points?: Array<[number, number]>;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface NormalizedGeoRegion {
  label?: string;
  points: Array<[number, number]>;
  fill?: string;
  stroke?: string;
}

export interface NormalizedGeoSpec {
  mode: 'map' | 'euclidean';
  scope?: string;
  // Map mode
  markers?: NormalizedGeoMarker[];
  routes?: NormalizedGeoRoute[];
  regions?: NormalizedGeoRegion[];
  // Euclidean mode
  points?: Array<{ id?: string; label?: string; x: number; y: number; color?: string }>;
  segments?: Array<{
    from: string | [number, number];
    to: string | [number, number];
    label?: string;
    color?: string;
    dashed?: boolean;
  }>;
  circles?: Array<{
    center: string | [number, number];
    r?: number;
    radius?: number;
    label?: string;
    color?: string;
    fill?: string;
  }>;
  polygons?: Array<{
    vertices: Array<string | [number, number]>;
    label?: string;
    fill?: string;
    stroke?: string;
  }>;
  angles?: Array<{
    vertex: string | [number, number];
    a: string | [number, number];
    b: string | [number, number];
    label?: string;
  }>;
  viewBox?: [number, number, number, number];
  raw?: unknown;
}

export interface NormalizedMcq {
  id: string;
  stim: NormalizedMicroBlock[];
  opts: string[];
  a: number;
  expBlocks: NormalizedMicroBlock[];
  hint?: string;
  diff?: 'easy' | 'medium' | 'hard';
  topic?: string;
  questionType?: 'single' | 'multi';
  ansIndices?: number[];
  optIds?: string[];
  optWhys?: Array<string | undefined>;
}

export interface NormalizedMicroBlock {
  id?: string;
  k: string;
  t?: string;
  sub?: string;
  c?: string;
  lang?: string;
  items?: string[];
  pairs?: NormalizedPair[];
  headers?: string[];
  rows?: string[][];
  leftTitle?: string;
  rightTitle?: string;
  height?: number;
  chart?: NormalizedChartSpec;
  plot?: NormalizedPlotSpec;
  geo?: NormalizedGeoSpec;
  mcq?: NormalizedMcq;
  unknown?: boolean;
  rawFallback?: unknown;
}

export interface NormalizedChapter {
  id: string;
  schemaVersion: number;
  title: string;
  subtitle?: string;
  summary?: string;
  author?: string;
  subject?: string;
  dir: 'ltr' | 'rtl';
  estReadMins?: number;
  blocks: NormalizedMicroBlock[];
  questions: NormalizedMcq[];
  diagnostics: {
    sourceShape: string;
    inlineMcqCount: number;
    unknownBlockCount: number;
    totalBlocks: number;
    totalQuestions: number;
  };
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function trimOrUndefined(value: unknown): string | undefined {
  const s = asString(value).trim();
  return s ? s : undefined;
}

function stripOuterMathDelimiters(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length >= 4) {
    return trimmed.slice(2, -2).trim();
  }
  if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length >= 4) {
    return trimmed.slice(2, -2).trim();
  }
  if (trimmed.startsWith('$') && trimmed.endsWith('$') && trimmed.length >= 2 && !trimmed.slice(1, -1).includes('$')) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function splitTitleAndCaption(raw: string | undefined): { sub?: string; c?: string } {
  if (!raw) return {};
  const parts = raw.split(' :: ').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { sub: parts[0] };
  return {
    sub: parts[0],
    c: parts.slice(1).join(' — '),
  };
}

function parsePairString(line: string, primarySep: string, fallbackSep?: string): NormalizedPair {
  const sep =
    line.includes(primarySep)
      ? primarySep
      : fallbackSep && line.includes(fallbackSep)
        ? fallbackSep
        : primarySep.trim() && line.includes(primarySep.trim())
          ? primarySep.trim()
          : fallbackSep && fallbackSep.trim() && line.includes(fallbackSep.trim())
            ? fallbackSep.trim()
            : '';

  if (!sep) {
    return { key: line.trim(), value: '' };
  }
  const parts = line.split(sep).map((s) => s.trim());
  const key = parts[0] ?? '';
  const value = parts[1] ?? '';
  const meta = parts.length > 2 ? parts.slice(2).join(' · ') : undefined;
  return { key, value, ...(meta ? { meta } : {}) };
}

function normalizePairsInput(raw: unknown): NormalizedPair[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: NormalizedPair[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      if (entry.trim()) out.push(parsePairString(entry, ' :: ', ' || '));
      continue;
    }
    if (entry && typeof entry === 'object') {
      const o = entry as Record<string, unknown>;
      const key = asString(o.key ?? o.k ?? o.term ?? o.title ?? o.eq ?? o.speaker ?? o.label ?? o.front ?? o.prompt).trim();
      const value = asString(o.value ?? o.v ?? o.body ?? o.note ?? o.detail ?? o.text ?? o.back ?? o.answer).trim();
      const meta = trimOrUndefined(o.meta ?? o.year ?? o.time ?? o.role ?? o.sub ?? o.unit);
      if (key || value || meta) {
        out.push({ key, value, ...(meta ? { meta } : {}) });
      }
    }
  }
  return out.length > 0 ? out : undefined;
}

function normalizeStringItems(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      if (item.length > 0) out.push(item);
    } else if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      const left = asString(o.title ?? o.term ?? o.label ?? o.step ?? o.year).trim();
      const right = asString(o.body ?? o.value ?? o.detail ?? o.text).trim();
      const combined = left && right ? `${left}: ${right}` : left || right;
      if (combined) out.push(combined);
    } else if (item !== null && item !== undefined) {
      out.push(String(item));
    }
  }
  return out.length > 0 ? out : undefined;
}

function tryParseJson(input: unknown): unknown {
  if (input && typeof input === 'object') return input;
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  // Strip markdown json fences if accidentally wrapped
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function normalizeChartSpec(parsed: unknown): NormalizedChartSpec | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;
  const obj = parsed as Record<string, unknown>;
  const rawType = asString(obj.type ?? obj.chartType ?? 'bar').toLowerCase();
  const validTypes = new Set(['bar', 'hist', 'line', 'area', 'scatter', 'pie', 'radar']);
  const mappedType =
    rawType === 'histogram'
      ? 'hist'
      : validTypes.has(rawType)
        ? (rawType as NormalizedChartSpec['type'])
        : 'bar';

  // Shape 1: Prompt Master { chartType, xAxisKey, series[{key,label}], data[] }
  if (Array.isArray(obj.data) && obj.data.length > 0) {
    const dataRows = obj.data.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
    const xKey = asString(obj.xAxisKey ?? obj.xKey ?? obj.labelKey ?? 'label');
    const labels = dataRows.map((row, i) =>
      asString(row[xKey] ?? row.label ?? row.name ?? row.x ?? row.category ?? `${i + 1}`)
    );

    let series: NormalizedChartSeries[] = [];
    if (Array.isArray(obj.series) && obj.series.length > 0) {
      series = obj.series.map((s) => {
        const sObj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
        const dataKey = asString(sObj.key ?? sObj.dataKey ?? sObj.name ?? 'value');
        const name = asString(sObj.label ?? sObj.name ?? dataKey);
        const values = Array.isArray(sObj.values)
          ? sObj.values.map((v) => Number(v) || 0)
          : dataRows.map((row) => Number(row[dataKey]) || 0);
        return {
          name,
          values,
          color: trimOrUndefined(sObj.color),
        };
      });
    } else {
      // Infer numeric keys from data[0]
      const sample = dataRows[0] || {};
      const valKeys = Object.keys(sample).filter(
        (k) => k !== xKey && typeof sample[k] === 'number'
      );
      if (valKeys.length > 0) {
        series = valKeys.map((k) => ({
          name: k,
          values: dataRows.map((row) => Number(row[k]) || 0),
        }));
      }
    }

    if (series.length > 0) {
      return {
        type: mappedType,
        labels,
        series,
        xLabel: trimOrUndefined(obj.xLabel ?? obj.xAxisLabel),
        yLabel: trimOrUndefined(obj.yLabel ?? obj.yAxisLabel),
        unit: trimOrUndefined(obj.unit),
        raw: parsed,
      };
    }
  }

  // Shape 2: Canonical { type, labels[], series[{name,values[]}] }
  if (Array.isArray(obj.series) && obj.series.length > 0) {
    const first = obj.series[0];
    if (first && typeof first === 'object' && 'value' in (first as object) && !('values' in (first as object))) {
      // Legacy flat series: [{ label, value, unit? }]
      const flat = obj.series as Array<Record<string, unknown>>;
      return {
        type: mappedType,
        labels: flat.map((f, i) => asString(f.label ?? f.name ?? `${i + 1}`)),
        series: [
          {
            name: asString(obj.seriesLabel ?? 'Value'),
            values: flat.map((f) => Number(f.value) || 0),
          },
        ],
        unit: trimOrUndefined(obj.unit ?? flat[0]?.unit),
        xLabel: trimOrUndefined(obj.xLabel),
        yLabel: trimOrUndefined(obj.yLabel),
        raw: parsed,
      };
    }

    const labels = Array.isArray(obj.labels) ? obj.labels.map((l) => asString(l)) : [];
    const series: NormalizedChartSeries[] = obj.series.map((s, idx) => {
      const sObj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
      return {
        name: asString(sObj.name ?? sObj.label ?? `Series ${idx + 1}`),
        values: Array.isArray(sObj.values) ? sObj.values.map((v) => Number(v) || 0) : [],
        color: trimOrUndefined(sObj.color),
      };
    });

    return {
      type: mappedType,
      labels:
        labels.length > 0
          ? labels
          : (series[0]?.values || []).map((_, i) => String(i + 1)),
      series,
      xLabel: trimOrUndefined(obj.xLabel),
      yLabel: trimOrUndefined(obj.yLabel),
      unit: trimOrUndefined(obj.unit),
      raw: parsed,
    };
  }

  return undefined;
}

function normalizePlotSpec(parsed: unknown, fallbackObj?: Record<string, unknown>): NormalizedPlotSpec | undefined {
  const obj = (parsed && typeof parsed === 'object' ? parsed : fallbackObj) as Record<string, unknown> | undefined;
  if (!obj) return undefined;

  const xDomain = Array.isArray(obj.xDomain) ? obj.xDomain.map(Number) : undefined;
  const yDomain = Array.isArray(obj.yDomain) ? obj.yDomain.map(Number) : undefined;

  const xMin = Number.isFinite(Number(obj.xMin))
    ? Number(obj.xMin)
    : xDomain && Number.isFinite(xDomain[0])
      ? xDomain[0]
      : -5;
  const xMax = Number.isFinite(Number(obj.xMax))
    ? Number(obj.xMax)
    : xDomain && Number.isFinite(xDomain[1])
      ? xDomain[1]
      : 5;
  const yMin = Number.isFinite(Number(obj.yMin))
    ? Number(obj.yMin)
    : yDomain && Number.isFinite(yDomain[0])
      ? yDomain[0]
      : -4;
  const yMax = Number.isFinite(Number(obj.yMax))
    ? Number(obj.yMax)
    : yDomain && Number.isFinite(yDomain[1])
      ? yDomain[1]
      : 4;

  const curves: NormalizedPlotCurve[] = [];

  // Prompt Master: expressions[{ fn, label }]
  if (Array.isArray(obj.expressions)) {
    for (const e of obj.expressions) {
      if (typeof e === 'string' && e.trim()) {
        curves.push({ expr: e.trim(), label: e.trim() });
      } else if (e && typeof e === 'object') {
        const eo = e as Record<string, unknown>;
        const expr = asString(eo.fn ?? eo.expr ?? eo.equation ?? eo.formula).trim();
        if (expr) {
          curves.push({
            expr,
            label: trimOrUndefined(eo.label ?? eo.name) ?? expr,
            color: trimOrUndefined(eo.color),
            dashed: Boolean(eo.dashed),
          });
        }
      }
    }
  }

  // Canonical: curves[{ expr, label }]
  if (Array.isArray(obj.curves)) {
    for (const c of obj.curves) {
      if (typeof c === 'string' && c.trim()) {
        curves.push({ expr: c.trim(), label: c.trim() });
      } else if (c && typeof c === 'object') {
        const co = c as Record<string, unknown>;
        const expr = asString(co.expr ?? co.fn ?? co.equation).trim();
        if (expr) {
          curves.push({
            expr,
            label: trimOrUndefined(co.label ?? co.name) ?? expr,
            color: trimOrUndefined(co.color),
            dashed: Boolean(co.dashed),
          });
        }
      }
    }
  }

  // Single expr fallback
  if (curves.length === 0 && typeof obj.expr === 'string' && obj.expr.trim()) {
    curves.push({
      expr: obj.expr.trim(),
      label: trimOrUndefined(obj.fnLabel) ?? obj.expr.trim(),
    });
  }

  const points: NormalizedPlotPointMarker[] = Array.isArray(obj.points)
    ? obj.points
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          x: Number(p.x) || 0,
          y: Number(p.y) || 0,
          label: trimOrUndefined(p.label),
        }))
    : [];

  if (curves.length === 0 && points.length === 0) return undefined;

  return {
    xMin,
    xMax: xMax === xMin ? xMin + 10 : xMax,
    yMin,
    yMax: yMax === yMin ? yMin + 10 : yMax,
    curves,
    ...(points.length > 0 ? { points } : {}),
    xLabel: trimOrUndefined(obj.xLabel),
    yLabel: trimOrUndefined(obj.yLabel),
    raw: parsed ?? obj,
  };
}

function normalizeGeoSpec(parsed: unknown): NormalizedGeoSpec | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;
  const obj = parsed as Record<string, unknown>;
  const hasMapFields =
    obj.mode === 'map' ||
    Array.isArray(obj.markers) ||
    Array.isArray(obj.routes) ||
    Array.isArray(obj.regions) ||
    typeof obj.scope === 'string';

  const mode: 'map' | 'euclidean' = hasMapFields ? 'map' : 'euclidean';

  return {
    mode,
    scope: trimOrUndefined(obj.scope),
    markers: Array.isArray(obj.markers) ? (obj.markers as NormalizedGeoMarker[]) : undefined,
    routes: Array.isArray(obj.routes) ? (obj.routes as NormalizedGeoRoute[]) : undefined,
    regions: Array.isArray(obj.regions) ? (obj.regions as NormalizedGeoRegion[]) : undefined,
    points: Array.isArray(obj.points)
      ? (obj.points as NormalizedGeoSpec['points'])
      : undefined,
    segments: Array.isArray(obj.segments)
      ? (obj.segments as NormalizedGeoSpec['segments'])
      : undefined,
    circles: Array.isArray(obj.circles)
      ? (obj.circles as NormalizedGeoSpec['circles'])
      : undefined,
    polygons: Array.isArray(obj.polygons)
      ? (obj.polygons as NormalizedGeoSpec['polygons'])
      : undefined,
    angles: Array.isArray(obj.angles)
      ? (obj.angles as NormalizedGeoSpec['angles'])
      : undefined,
    viewBox: Array.isArray(obj.viewBox) && obj.viewBox.length === 4
      ? (obj.viewBox.map(Number) as [number, number, number, number])
      : undefined,
    raw: parsed,
  };
}

function extractWrappedMcqSource(rawObj: Record<string, unknown>): Record<string, unknown> {
  const candidates: unknown[] = [
    rawObj.p,
    Array.isArray(rawObj.d) && rawObj.d.length > 0 ? rawObj.d[0] : undefined,
    rawObj.payload,
    rawObj.data,
  ];
  const headerMeta = parseMcqTopicAndDiff(
    trimOrUndefined(rawObj.t ?? rawObj.title ?? rawObj.sub ?? rawObj.subtitle ?? rawObj.label)
  );

  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    const parsed =
      typeof candidate === 'string'
        ? tryParseJson(candidate)
        : typeof candidate === 'object' && !Array.isArray(candidate)
          ? candidate
          : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const innerObj = parsed as Record<string, unknown>;
      const hasInnerOpts =
        Array.isArray(innerObj.opts) ||
        Array.isArray(innerObj.options) ||
        Array.isArray(innerObj.o);
      const hasInnerAnswer =
        innerObj.a !== undefined ||
        innerObj.ans !== undefined ||
        innerObj.answer !== undefined ||
        innerObj.answerIndex !== undefined ||
        innerObj.correctIndex !== undefined;
      if (hasInnerOpts || hasInnerAnswer || innerObj.q !== undefined) {
        return {
          ...innerObj,
          id: rawObj.id ?? innerObj.id,
          topic: innerObj.topic ?? rawObj.topic ?? headerMeta.topic,
          diff:
            innerObj.diff ??
            innerObj.difficulty ??
            rawObj.diff ??
            rawObj.difficulty ??
            headerMeta.diff,
          c: rawObj.c ?? rawObj.caption ?? innerObj.c,
        };
      }
    }
  }

  if (headerMeta.topic || headerMeta.diff) {
    return {
      ...rawObj,
      topic: rawObj.topic ?? headerMeta.topic,
      diff: rawObj.diff ?? rawObj.difficulty ?? headerMeta.diff,
    };
  }
  return rawObj;
}

function hasDirectMcqShape(obj: Record<string, unknown>): boolean {
  const hasOpts = Array.isArray(obj.opts) || Array.isArray(obj.options) || Array.isArray(obj.o);
  const hasAnswer =
    obj.a !== undefined ||
    obj.ans !== undefined ||
    obj.answer !== undefined ||
    obj.answerIndex !== undefined ||
    obj.correctIndex !== undefined;
  return hasOpts && hasAnswer;
}

export function isMcqLikeObject(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  if (hasDirectMcqShape(obj)) return true;
  const unwrapped = extractWrappedMcqSource(obj);
  return unwrapped !== obj && hasDirectMcqShape(unwrapped);
}

function resolveAnswerIndex(rawAnswer: unknown, opts: string[], optIds?: string[]): number {
  if (typeof rawAnswer === 'number' && Number.isFinite(rawAnswer)) {
    return Math.max(0, Math.min(opts.length - 1, Math.floor(rawAnswer)));
  }
  const str = asString(rawAnswer).trim();
  if (!str) return 0;

  // Match explicit option id first (case-insensitive)
  if (optIds && optIds.length > 0) {
    const idIdx = optIds.findIndex((id) => id.trim().toLowerCase() === str.toLowerCase());
    if (idIdx >= 0) return idIdx;
  }

  // Letter "A"-"F" (case-insensitive, optionally followed by "." or ")")
  const letterMatch = str.match(/^([A-Fa-f])[.)]?$/);
  if (letterMatch) {
    const idx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < opts.length) return idx;
  }

  // Numeric string "0"-"5"
  if (/^\d+$/.test(str)) {
    const n = parseInt(str, 10);
    if (n >= 0 && n < opts.length) return n;
  }

  // Exact option text match
  const exactIdx = opts.findIndex((o) => o.trim().toLowerCase() === str.toLowerCase());
  if (exactIdx >= 0) return exactIdx;

  // Prefix option text match
  const prefixIdx = opts.findIndex(
    (o) => str.length > 3 && o.trim().toLowerCase().includes(str.toLowerCase())
  );
  if (prefixIdx >= 0) return prefixIdx;

  return 0;
}

function resolveAnswerIndices(rawAnswer: unknown, opts: string[], optIds?: string[]): number[] {
  if (Array.isArray(rawAnswer)) {
    const found = new Set<number>();
    for (const item of rawAnswer) {
      if (item === null || item === undefined) continue;
      if (typeof item === 'number' && Number.isFinite(item)) {
        const clamped = Math.max(0, Math.min(opts.length - 1, Math.floor(item)));
        found.add(clamped);
        continue;
      }
      const str = asString(item).trim();
      if (!str) continue;
      found.add(resolveAnswerIndex(str, opts, optIds));
    }
    if (found.size > 0) {
      return Array.from(found).sort((a, b) => a - b);
    }
  }
  return [resolveAnswerIndex(rawAnswer, opts, optIds)];
}

function parseMcqTopicAndDiff(rawT: string | undefined): {
  topic?: string;
  diff?: NormalizedMcq['diff'];
} {
  if (!rawT) return {};
  const parts = rawT.split('::').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return {};
  if (parts.length === 1) return { topic: parts[0] };
  const lastLower = parts[parts.length - 1].toLowerCase();
  if (lastLower === 'easy' || lastLower === 'medium' || lastLower === 'hard') {
    const topicPart = parts.slice(0, -1).join(' :: ').trim();
    return {
      ...(topicPart ? { topic: topicPart } : {}),
      diff: lastLower,
    };
  }
  return { topic: parts.join(' :: ') };
}

function parseBlockArrayFromUnknown(raw: unknown, prefix: string): NormalizedMicroBlock[] {
  if (Array.isArray(raw)) {
    return raw.map((item, i) => normalizeBlock(item, i, prefix));
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const parsed = tryParseJson(trimmed);
      if (parsed) {
        if (Array.isArray(parsed)) {
          return parsed.map((item, i) => normalizeBlock(item, i, prefix));
        }
        return [normalizeBlock(parsed, 0, prefix)];
      }
    }
    return [{ k: 'p', t: trimmed }];
  }
  if (raw && typeof raw === 'object') {
    return [normalizeBlock(raw, 0, prefix)];
  }
  return [];
}

export function normalizeMcq(
  raw: unknown,
  idx: number,
  sectionPrefix: 's1' | 's2' = 's2'
): NormalizedMcq | null {
  if (!raw || typeof raw !== 'object') return null;
  let obj = raw as Record<string, unknown>;

  // Unwrap p, d[], payload, or data MCQ wrapper payloads (including t/sub/label headers)
  obj = extractWrappedMcqSource(obj);

  const rawOpts = Array.isArray(obj.opts)
    ? obj.opts
    : Array.isArray(obj.options)
      ? obj.options
      : Array.isArray(obj.o)
        ? obj.o
        : [];
  const optIds: string[] = [];
  const opts: string[] = [];
  const optWhys: Array<string | undefined> = [];
  let hasAnyWhy = false;
  for (let i = 0; i < rawOpts.length; i++) {
    const entry = rawOpts[i];
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const eo = entry as Record<string, unknown>;
      const optId = trimOrUndefined(eo.id ?? eo.key) ?? String.fromCharCode(65 + i);
      const optText = asString(eo.text ?? eo.value ?? eo.body ?? eo.opt ?? eo.label ?? '');
      const optWhy = trimOrUndefined(eo.why ?? eo.rationale ?? eo.exp ?? eo.explanation ?? eo.feedback);
      optIds.push(optId);
      opts.push(optText);
      optWhys.push(optWhy);
      if (optWhy) hasAnyWhy = true;
    } else {
      optIds.push(String.fromCharCode(65 + i));
      opts.push(asString(entry));
      optWhys.push(undefined);
    }
  }
  if (opts.length === 0) return null;

  // Normalize stimulus blocks
  let stim: NormalizedMicroBlock[] = [];
  if (obj.stim !== undefined) {
    stim = parseBlockArrayFromUnknown(obj.stim, `${sectionPrefix}-q${idx + 1}-stim`);
  } else if (obj.stimBlocks !== undefined) {
    stim = parseBlockArrayFromUnknown(obj.stimBlocks, `${sectionPrefix}-q${idx + 1}-stim`);
  } else if (Array.isArray(obj.d) && obj.d.length > 0 && !obj.q) {
    stim = obj.d.map((line) => ({ k: 'p', t: asString(line) }));
  }

  // Merge legacy q / prompt string as trailing prompt block if not already present
  const qStr = trimOrUndefined(obj.q ?? obj.prompt ?? obj.question);
  if (qStr) {
    const alreadyHas = stim.some((b) => (b.t || '').trim() === qStr);
    if (!alreadyHas) {
      stim.push({ k: 'p', t: qStr });
    }
  }

  if (stim.length === 0 && trimOrUndefined(obj.t)) {
    stim.push({ k: 'p', t: asString(obj.t).trim() });
  }

  // Normalize explanation blocks
  let expBlocks: NormalizedMicroBlock[] = [];
  if (obj.expBlocks !== undefined) {
    expBlocks = parseBlockArrayFromUnknown(obj.expBlocks, `${sectionPrefix}-q${idx + 1}-exp`);
  } else if (obj.exp !== undefined) {
    expBlocks = parseBlockArrayFromUnknown(obj.exp, `${sectionPrefix}-q${idx + 1}-exp`);
  } else if (obj.explanation !== undefined) {
    expBlocks = parseBlockArrayFromUnknown(obj.explanation, `${sectionPrefix}-q${idx + 1}-exp`);
  }

  const rawDiff = asString(obj.diff ?? obj.difficulty).toLowerCase();
  const diff: NormalizedMcq['diff'] =
    rawDiff === 'easy' || rawDiff === 'medium' || rawDiff === 'hard'
      ? rawDiff
      : undefined;

  const fallbackId =
    sectionPrefix === 's1'
      ? `s1-q-${String(idx + 1).padStart(2, '0')}`
      : `q-${String(idx + 1).padStart(2, '0')}`;

  const rawAnswer = obj.ans ?? obj.a ?? obj.answer ?? obj.answerIndex ?? obj.correctIndex;
  const ansIndices = resolveAnswerIndices(rawAnswer, opts, optIds);
  const rawType = asString(obj.type).toLowerCase();
  const questionType: 'single' | 'multi' =
    rawType === 'multi' || rawType === 'multiple' || ansIndices.length > 1
      ? 'multi'
      : 'single';
  const hint = trimOrUndefined(obj.hint);

  return {
    id: trimOrUndefined(obj.id) ?? fallbackId,
    stim,
    opts,
    a: ansIndices[0] ?? 0,
    expBlocks,
    ...(hint ? { hint } : {}),
    ...(diff ? { diff } : {}),
    ...(trimOrUndefined(obj.topic ?? obj.tag) ? { topic: trimOrUndefined(obj.topic ?? obj.tag) } : {}),
    questionType,
    ansIndices,
    optIds,
    ...(hasAnyWhy ? { optWhys } : {}),
  };
}

export function normalizeBlock(
  raw: unknown,
  idx: number,
  contextId = 's1',
  inlineMcqCounter?: { count: number }
): NormalizedMicroBlock {
  if (typeof raw === 'string') {
    return { id: `${contextId}-b-${idx + 1}`, k: 'p', t: raw };
  }
  if (!raw || typeof raw !== 'object') {
    return { id: `${contextId}-b-${idx + 1}`, k: 'unknown', t: asString(raw), unknown: true, rawFallback: raw };
  }

  const obj = raw as Record<string, unknown>;
  const rawKind = asString(obj.k ?? obj.kind ?? obj.type ?? 'p').trim().toLowerCase() || 'p';

  // Legacy or inline MCQ embedded inside Section 1 blocks[]
  if (rawKind === 'mcq' || isMcqLikeObject(obj)) {
    if (obj.mcq && typeof obj.mcq === 'object' && 'opts' in (obj.mcq as object) && 'stim' in (obj.mcq as object)) {
      return {
        id: trimOrUndefined(obj.id) ?? (obj.mcq as NormalizedMcq).id,
        k: 'mcq',
        mcq: obj.mcq as NormalizedMcq,
        c: trimOrUndefined(obj.c ?? obj.caption),
      };
    }

    // Handle wrapped MCQs (p, d[], payload, or data) with t/title/sub/label metadata
    const mcqSource = extractWrappedMcqSource(obj);

    const mcqIdx = inlineMcqCounter ? inlineMcqCounter.count++ : idx;
    const mcq = normalizeMcq(mcqSource, mcqIdx, 's1');
    if (mcq) {
      return {
        id: trimOrUndefined(obj.id) ?? mcq.id,
        k: 'mcq',
        mcq,
        c: trimOrUndefined(obj.c ?? obj.caption),
      };
    }
  }

  const id = trimOrUndefined(obj.id);
  const oldT = trimOrUndefined(obj.t ?? obj.title);
  const oldSub = trimOrUndefined(obj.sub ?? obj.subtitle ?? obj.label);
  const oldC = trimOrUndefined(obj.c ?? obj.caption);
  const hasD = Array.isArray(obj.d);
  const dArr = hasD ? (obj.d as unknown[]).map((v) => asString(v)) : [];

  // ── 1. Typography: h1 | h2 | h3 ────────────────────────────────────────────
  if (rawKind === 'h1' || rawKind === 'h2' || rawKind === 'h3') {
    return {
      id,
      k: rawKind,
      t: oldT ?? trimOrUndefined(obj.text) ?? (dArr[0] || ''),
      c: oldC,
    };
  }

  // ── 2. Typography: p | para | lead ─────────────────────────────────────────
  if (rawKind === 'p' || rawKind === 'para' || rawKind === 'lead') {
    if (hasD && dArr.length > 0) {
      return {
        id,
        k: rawKind,
        t: dArr.filter(Boolean).join('\n\n'),
        sub: oldSub ?? oldT,
        c: oldC,
      };
    }
    return {
      id,
      k: rawKind,
      t: trimOrUndefined(obj.text ?? obj.body) ?? oldT ?? oldC ?? '',
      sub: oldSub,
      c: obj.text !== undefined || obj.body !== undefined ? oldC : undefined,
    };
  }

  // ── 3. Callouts ────────────────────────────────────────────────────────────
  if (CALLOUT_KINDS.has(rawKind)) {
    if (hasD && dArr.length > 0) {
      return {
        id,
        k: rawKind,
        sub: oldT ?? oldSub,
        t: dArr.filter(Boolean).join('\n\n'),
        c: oldC,
      };
    }
    const explicitBody = trimOrUndefined(obj.text ?? obj.body);
    const canonicalBody = explicitBody ?? trimOrUndefined(obj.t) ?? '';
    const explicitTitle = trimOrUndefined(obj.title);
    const heading =
      oldSub ??
      (explicitBody !== undefined ? explicitTitle ?? trimOrUndefined(obj.t) : explicitTitle);
    return {
      id,
      k: rawKind,
      sub: heading,
      t: canonicalBody,
      c: oldC,
    };
  }

  // ── 4. Quote ───────────────────────────────────────────────────────────────
  if (rawKind === 'quote') {
    if (hasD && dArr.length > 0) {
      return {
        id,
        k: 'quote',
        sub: oldT ?? oldSub ?? trimOrUndefined(obj.author),
        t: dArr[0] ?? '',
        c: dArr.slice(1).filter(Boolean).join(' ') || oldC,
      };
    }
    return {
      id,
      k: 'quote',
      t: trimOrUndefined(obj.text ?? obj.body ?? obj.t) ?? '',
      sub: trimOrUndefined(obj.author) ?? oldSub ?? (obj.text || obj.body ? trimOrUndefined(obj.title) : undefined),
      c: oldC,
    };
  }

  // ── 5. Formula / Math ──────────────────────────────────────────────────────
  if (rawKind === 'formula' || rawKind === 'math') {
    if (hasD && dArr.length > 0) {
      const pairs = dArr
        .slice(1)
        .filter((s) => s.trim().length > 0)
        .map((line) => parsePairString(line, ' :: ', ' || '));
      return {
        id,
        k: rawKind,
        sub: oldT ?? oldSub,
        t: stripOuterMathDelimiters(dArr[0] ?? ''),
        pairs: pairs.length > 0 ? pairs : normalizePairsInput(obj.pairs),
        c: oldC,
      };
    }
    const rawMath = trimOrUndefined(obj.tex ?? obj.text ?? obj.t) ?? oldC ?? '';
    const hasExplicitTex = obj.tex !== undefined || obj.text !== undefined;
    return {
      id,
      k: rawKind,
      sub: oldSub ?? (hasExplicitTex ? trimOrUndefined(obj.title ?? obj.t) : trimOrUndefined(obj.title)),
      t: stripOuterMathDelimiters(rawMath),
      pairs: normalizePairsInput(obj.pairs),
      c: rawMath !== oldC ? oldC : undefined,
    };
  }

  // ── 6. Code ────────────────────────────────────────────────────────────────
  if (rawKind === 'code') {
    if (hasD && dArr.length > 0) {
      const [subPart, capPart] = (oldT || '').split(' :: ').map((s) => s.trim());
      return {
        id,
        k: 'code',
        sub: subPart || oldSub,
        lang: trimOrUndefined(obj.lang) ?? (subPart || oldSub),
        t: dArr[0] ?? '',
        items: dArr.slice(1).filter(Boolean),
        c: capPart || oldC,
      };
    }
    const hasExplicitCode = obj.code !== undefined || obj.text !== undefined;
    return {
      id,
      k: 'code',
      sub: oldSub ?? (hasExplicitCode ? trimOrUndefined(obj.title ?? obj.t) : trimOrUndefined(obj.title)),
      lang: trimOrUndefined(obj.lang) ?? oldSub,
      t: asString(obj.code ?? obj.text ?? obj.t ?? ''),
      items: normalizeStringItems(obj.items ?? obj.stdout),
      c: oldC,
    };
  }

  // ── 7. Diff ────────────────────────────────────────────────────────────────
  if (rawKind === 'diff') {
    if (hasD && dArr.length > 0) {
      return {
        id,
        k: 'diff',
        sub: oldT ?? oldSub,
        t: dArr[0] ?? '',
        items: dArr,
        pairs: normalizePairsInput(obj.pairs),
        c: oldC,
      };
    }
    const items = normalizeStringItems(obj.items) ?? (obj.before || obj.after ? [asString(obj.before), asString(obj.after)] : undefined);
    return {
      id,
      k: 'diff',
      sub: oldSub ?? oldT,
      t: trimOrUndefined(obj.text ?? obj.before) ?? (items?.[0] || ''),
      items,
      pairs: normalizePairsInput(obj.pairs),
      c: oldC,
    };
  }

  // ── 8. Lists & Tree ────────────────────────────────────────────────────────
  if (LIST_KINDS.has(rawKind)) {
    if (hasD && dArr.length > 0) {
      return {
        id,
        k: rawKind,
        sub: oldT ?? oldSub,
        items: dArr.filter(Boolean),
        c: oldC,
      };
    }
    return {
      id,
      k: rawKind,
      sub: oldSub ?? oldT,
      items: normalizeStringItems(obj.items),
      t: trimOrUndefined(obj.text),
      c: oldC,
    };
  }

  // ── 9. Table ───────────────────────────────────────────────────────────────
  if (rawKind === 'table') {
    if (hasD && dArr.length > 0) {
      const matrix = dArr
        .filter((line) => line.trim().length > 0)
        .map((line) => line.split(' || ').map((cell) => cell.trim()));
      if (matrix.length >= 2) {
        return {
          id,
          k: 'table',
          sub: oldT ?? oldSub,
          headers: matrix[0],
          rows: matrix.slice(1),
          c: oldC,
        };
      }
      return {
        id,
        k: 'table',
        sub: oldT ?? oldSub,
        headers: [],
        rows: matrix,
        c: oldC,
      };
    }
    return {
      id,
      k: 'table',
      sub: oldSub ?? oldT,
      headers: Array.isArray(obj.headers) ? obj.headers.map(asString) : undefined,
      rows: Array.isArray(obj.rows)
        ? obj.rows.map((r) => (Array.isArray(r) ? r.map(asString) : [asString(r)]))
        : undefined,
      c: oldC,
    };
  }

  // ── 10. Compare / Parallel ─────────────────────────────────────────────────
  if (COMPARE_KINDS.has(rawKind)) {
    const rawColHeader = oldSub && oldSub.includes('||') ? oldSub : oldT && oldT.includes('||') ? oldT : '';
    const [leftSub, rightSub] = rawColHeader
      ? rawColHeader.split('||').map((s) => s.trim())
      : ['', ''];
    const cleanSub = rawColHeader
      ? trimOrUndefined(obj.title) ?? (leftSub && rightSub ? `${leftSub} vs. ${rightSub}` : undefined)
      : oldSub ?? oldT;
    if (hasD && dArr.length > 0) {
      const pairs = dArr
        .filter((l) => l.trim().length > 0)
        .map((line) => parsePairString(line, ' || ', ' :: '));
      return {
        id,
        k: rawKind,
        sub: cleanSub,
        leftTitle: trimOrUndefined(obj.leftTitle) ?? (leftSub || undefined),
        rightTitle: trimOrUndefined(obj.rightTitle) ?? (rightSub || undefined),
        pairs,
        c: oldC,
      };
    }
    return {
      id,
      k: rawKind,
      sub: cleanSub,
      leftTitle: trimOrUndefined(obj.leftTitle) ?? (leftSub || undefined),
      rightTitle: trimOrUndefined(obj.rightTitle) ?? (rightSub || undefined),
      pairs: normalizePairsInput(obj.pairs),
      items: normalizeStringItems(obj.items),
      c: oldC,
    };
  }

  // ── 11. Structured Pairs ("::" separated) ──────────────────────────────────
  if (PAIR_COLON_KINDS.has(rawKind)) {
    if (hasD && dArr.length > 0) {
      const pairs = dArr
        .filter((l) => l.trim().length > 0)
        .map((line) => parsePairString(line, ' :: ', ' || '));
      return {
        id,
        k: rawKind,
        sub: oldT ?? oldSub,
        pairs,
        c: oldC,
      };
    }
    let pairs = normalizePairsInput(obj.pairs);
    if (!pairs && Array.isArray(obj.steps)) {
      pairs = normalizePairsInput(obj.steps);
    }
    if (!pairs && Array.isArray(obj.stats)) {
      pairs = normalizePairsInput(obj.stats);
    }
    if (!pairs && (obj.front !== undefined || obj.back !== undefined || obj.prompt !== undefined || obj.answer !== undefined)) {
      pairs = [
        {
          key: asString(obj.front ?? obj.prompt ?? oldT),
          value: asString(obj.back ?? obj.answer ?? obj.text),
        },
      ];
    }
    const items = !pairs ? normalizeStringItems(obj.items) : undefined;
    if (!pairs && items && items.length > 0) {
      pairs = items.map((line) => parsePairString(line, ' :: ', ' || '));
    }
    return {
      id,
      k: rawKind,
      sub: oldSub ?? oldT,
      pairs,
      t: !pairs ? trimOrUndefined(obj.text ?? obj.body) : undefined,
      c: oldC,
    };
  }

  // ── 12. Raw-text Visuals: svg | mermaid | smiles | abc | html5 ─────────────
  if (RAW_TEXT_VISUAL_KINDS.has(rawKind)) {
    if (hasD && dArr.length > 0) {
      const split = splitTitleAndCaption(oldT);
      return {
        id,
        k: rawKind,
        sub: split.sub ?? oldSub,
        c: split.c ?? oldC,
        t: dArr.join('\n'),
        height: typeof obj.height === 'number' ? obj.height : undefined,
      };
    }

    const explicitSource =
      obj[rawKind] ??
      (rawKind === 'html5' ? obj.html : undefined) ??
      obj.code ??
      obj.content ??
      obj.text;
    let body = asString(explicitSource ?? obj.t ?? '');
    let sub =
      oldSub ??
      (explicitSource !== undefined ? trimOrUndefined(obj.title) : trimOrUndefined(obj.title));
    let caption = oldC;

    if (rawKind === 'svg' && !/<svg[\s>]/i.test(body)) {
      if (sub && /<svg[\s>]/i.test(sub)) {
        body = sub;
        sub = undefined;
      } else if (caption && /<svg[\s>]/i.test(caption)) {
        body = caption;
        caption = undefined;
      } else if (oldT && /<svg[\s>]/i.test(oldT)) {
        body = oldT;
      }
    }
    if (rawKind === 'html5' && !/<(!doctype|html|div|canvas|svg|script|style)/i.test(body)) {
      if (sub && /<(!doctype|html|div|canvas|svg|script|style)/i.test(sub)) {
        body = sub;
        sub = undefined;
      } else if (caption && /<(!doctype|html|div|canvas|svg|script|style)/i.test(caption)) {
        body = caption;
        caption = undefined;
      } else if (oldT && /<(!doctype|html|div|canvas|svg|script|style)/i.test(oldT)) {
        body = oldT;
      }
    }

    return {
      id,
      k: rawKind,
      sub,
      c: caption,
      t: body,
      height: typeof obj.height === 'number' ? obj.height : undefined,
    };
  }

  // ── 13. JSON Visuals: chart | plot | geo ───────────────────────────────────
  if (JSON_VISUAL_KINDS.has(rawKind)) {
    const split = splitTitleAndCaption(oldT);
    const candidates: unknown[] = [
      obj.p,
      hasD ? dArr[0] : undefined,
      rawKind === 'chart' ? obj.chart : rawKind === 'plot' ? obj.plot : obj.geo,
      obj.spec,
      obj.data,
      obj.t,
      obj.text,
    ];
    let parsedJson: unknown = null;
    for (const cand of candidates) {
      const attempt = tryParseJson(cand);
      if (attempt) {
        parsedJson = attempt;
        break;
      }
    }

    const base: NormalizedMicroBlock = {
      id,
      k: rawKind,
      sub: split.sub ?? oldSub,
      c: split.c ?? oldC,
      t: hasD ? dArr.join('\n') : trimOrUndefined(obj.text),
      rawFallback: parsedJson ?? obj,
    };

    if (rawKind === 'chart') {
      base.chart = normalizeChartSpec(parsedJson);
    } else if (rawKind === 'plot') {
      base.plot = normalizePlotSpec(parsedJson, obj);
    } else if (rawKind === 'geo') {
      base.geo = normalizeGeoSpec(parsedJson);
    }
    return base;
  }

  // ── 14. Unknown block fallback (NEVER silently drop!) ──────────────────────
  const fallbackPairs = normalizePairsInput(obj.pairs);
  const fallbackItems = hasD && dArr.length > 0 ? dArr.filter(Boolean) : normalizeStringItems(obj.items);
  return {
    id,
    k: rawKind,
    sub: oldSub ?? oldT,
    t: trimOrUndefined(obj.text ?? obj.body) ?? (hasD ? undefined : oldT),
    c: oldC,
    items: fallbackItems,
    pairs: fallbackPairs,
    unknown: true,
    rawFallback: raw,
  };
}

export function normalizeChapterPayload(rawInput: unknown, fallbackId = 'chapter-v2'): NormalizedChapter {
  let root: Record<string, unknown> = {};
  if (typeof rawInput === 'string') {
    const parsed = tryParseJson(rawInput);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      root = parsed as Record<string, unknown>;
    } else {
      return {
        id: fallbackId,
        schemaVersion: 2,
        title: 'Untitled Chapter',
        dir: 'ltr',
        blocks: [{ k: 'warn', sub: 'Invalid JSON Input', t: 'The provided chapter payload could not be parsed as a JSON object.' }],
        questions: [],
        diagnostics: {
          sourceShape: 'invalid',
          inlineMcqCount: 0,
          unknownBlockCount: 0,
          totalBlocks: 1,
          totalQuestions: 0,
        },
      };
    }
  } else if (rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)) {
    root = rawInput as Record<string, unknown>;
  }

  // Unwrap root sections defensively
  const sectionsObj =
    root.sections && typeof root.sections === 'object' && !Array.isArray(root.sections)
      ? (root.sections as Record<string, unknown>)
      : undefined;
  const contentSectionObj =
    root.contentSection && typeof root.contentSection === 'object' && !Array.isArray(root.contentSection)
      ? (root.contentSection as Record<string, unknown>)
      : undefined;
  const summativeObj =
    root.summativeAssessment && typeof root.summativeAssessment === 'object' && !Array.isArray(root.summativeAssessment)
      ? (root.summativeAssessment as Record<string, unknown>)
      : undefined;
  const assessmentObj =
    root.assessment && typeof root.assessment === 'object' && !Array.isArray(root.assessment)
      ? (root.assessment as Record<string, unknown>)
      : undefined;
  const secContentObj =
    sectionsObj?.content && typeof sectionsObj.content === 'object' && !Array.isArray(sectionsObj.content)
      ? (sectionsObj.content as Record<string, unknown>)
      : undefined;
  const secAssessmentObj =
    sectionsObj?.assessment && typeof sectionsObj.assessment === 'object' && !Array.isArray(sectionsObj.assessment)
      ? (sectionsObj.assessment as Record<string, unknown>)
      : undefined;

  let sourceShape = 'canonical-v2';
  let rawBlocks: unknown[] = [];
  if (Array.isArray(root.blocks)) {
    rawBlocks = root.blocks;
    sourceShape = 'canonical-v2';
  } else if (Array.isArray(contentSectionObj?.blocks)) {
    rawBlocks = contentSectionObj.blocks;
    sourceShape = 'contentSection';
  } else if (Array.isArray(root.contentSection)) {
    rawBlocks = root.contentSection;
    sourceShape = 'contentSection[]';
  } else if (Array.isArray(secContentObj?.blocks)) {
    rawBlocks = secContentObj.blocks;
    sourceShape = 'sections.content';
  } else if (Array.isArray(sectionsObj?.content)) {
    rawBlocks = sectionsObj.content;
    sourceShape = 'sections.content[]';
  } else if (Array.isArray(root.content)) {
    rawBlocks = root.content;
    sourceShape = 'content[]';
  }

  let rawQuestions: unknown[] = [];
  if (Array.isArray(root.questions)) {
    rawQuestions = root.questions;
  } else if (Array.isArray(root.mcqs)) {
    rawQuestions = root.mcqs;
  } else if (Array.isArray(root.quiz)) {
    rawQuestions = root.quiz;
  } else if (Array.isArray(summativeObj?.questions)) {
    rawQuestions = summativeObj.questions;
  } else if (Array.isArray(summativeObj?.mcqs)) {
    rawQuestions = summativeObj.mcqs;
  } else if (Array.isArray(root.summativeAssessment)) {
    rawQuestions = root.summativeAssessment;
  } else if (Array.isArray(assessmentObj?.questions)) {
    rawQuestions = assessmentObj.questions;
  } else if (Array.isArray(assessmentObj?.mcqs)) {
    rawQuestions = assessmentObj.mcqs;
  } else if (Array.isArray(root.assessment)) {
    rawQuestions = root.assessment;
  } else if (Array.isArray(secAssessmentObj?.questions)) {
    rawQuestions = secAssessmentObj.questions;
  } else if (Array.isArray(secAssessmentObj?.mcqs)) {
    rawQuestions = secAssessmentObj.mcqs;
  } else if (Array.isArray(sectionsObj?.assessment)) {
    rawQuestions = sectionsObj.assessment;
  } else if (Array.isArray(sectionsObj?.mcqs)) {
    rawQuestions = sectionsObj.mcqs;
  }

  const inlineMcqCounter = { count: 0 };
  const initialBlocks = rawBlocks.map((b, i) => normalizeBlock(b, i, 's1', inlineMcqCounter));
  const blocks = promoteCheckpointActivitiesToMcqs(initialBlocks, inlineMcqCounter);
  const questions = rawQuestions
    .map((q, i) => normalizeMcq(q, i, 's2'))
    .filter((q): q is NormalizedMcq => q !== null);

  const dirRaw = asString(root.dir ?? root.direction).toLowerCase();
  const langRaw = asString(root.language ?? root.lang).toLowerCase();
  const dir: 'ltr' | 'rtl' =
    dirRaw === 'rtl' || ['ar', 'he', 'fa', 'ur'].includes(langRaw) ? 'rtl' : 'ltr';

  const unknownBlockCount = blocks.filter((b) => b.unknown).length;
  const rawId = trimOrUndefined(root.id ?? root.chapterId ?? root.slug ?? root.chapterSlug) ?? fallbackId;

  return {
    id: rawId,
    schemaVersion: Number(root.schemaVersion ?? root.version ?? 2) || 2,
    title:
      trimOrUndefined(root.title) ??
      blocks.find((b) => b.k === 'h1')?.t ??
      'Untitled Chapter',
    subtitle: trimOrUndefined(root.subtitle ?? root.sub),
    summary: trimOrUndefined(root.summary ?? root.description),
    author: trimOrUndefined(root.author),
    subject: trimOrUndefined(root.subject ?? root.category ?? root.categoryName),
    dir,
    estReadMins: typeof root.estReadMins === 'number' ? root.estReadMins : undefined,
    blocks,
    questions,
    diagnostics: {
      sourceShape,
      inlineMcqCount: inlineMcqCounter.count,
      unknownBlockCount,
      totalBlocks: blocks.length,
      totalQuestions: questions.length,
    },
  };
}

function parseInlineMcqFromText(text: string): { stem: string; opts: string[] } | null {
  if (!text) return null;
  const optionMarkerRe = /(?:^|\n)\s*(?:\*\*([A-F])[.)]\*\*|\*\*([A-F])\*\*[.)]|([A-F])[.)])\s+/g;
  const matches: Array<{ letter: string; start: number; contentStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = optionMarkerRe.exec(text)) !== null) {
    const letter = (m[1] || m[2] || m[3] || '').toUpperCase();
    matches.push({
      letter,
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }
  if (matches.length < 2) return null;

  const expectedFirst = matches.findIndex((x) => x.letter === 'A');
  if (expectedFirst < 0) return null;
  const seq: typeof matches = [];
  let nextCharCode = 65;
  for (let i = expectedFirst; i < matches.length; i++) {
    if (matches[i].letter.charCodeAt(0) === nextCharCode) {
      seq.push(matches[i]);
      nextCharCode++;
    }
  }
  if (seq.length < 2) return null;

  const stem = text.slice(0, seq[0].start).trim();
  const opts: string[] = [];
  for (let i = 0; i < seq.length; i++) {
    const end = i + 1 < seq.length ? seq[i + 1].start : text.length;
    const rawOpt = text.slice(seq[i].contentStart, end).trim();
    if (rawOpt) opts.push(rawOpt);
  }
  if (opts.length < 2) return null;
  return { stem, opts };
}

function parseAnswerAndExplanationFromReveal(
  reveal: NormalizedMicroBlock,
  opts: string[]
): { answerIdx: number; expText: string; hint?: string } | null {
  const pairs = reveal.pairs || [];
  let hint: string | undefined;
  let answerVal = '';

  for (const pair of pairs) {
    const kLower = pair.key.toLowerCase();
    if (kLower.includes('hint') || kLower.includes('clue')) {
      hint = pair.meta ? `${pair.value} (${pair.meta})` : pair.value;
    } else if (
      kLower.includes('answer') ||
      kLower.includes('solution') ||
      kLower.includes('check') ||
      kLower.includes('explanation')
    ) {
      answerVal = pair.value;
    }
  }

  if (!answerVal && pairs.length === 1) {
    answerVal = pairs[0].value;
  }
  if (!answerVal && reveal.t) {
    answerVal = reveal.t;
  }
  if (!answerVal) return null;

  const leadLetter = answerVal.match(
    /^\s*(?:answer\s*[:\-]?\s*)?(?:\*\*([A-F])[.)]?\*\*|([A-F])[.)]?)(?:\s*[—–:\-]\s*|\s+|$)([\s\S]*)$/i
  );
  if (leadLetter) {
    const letter = (leadLetter[1] || leadLetter[2] || 'A').toUpperCase();
    const idx = letter.charCodeAt(0) - 65;
    if (idx >= 0 && idx < opts.length) {
      const cleanedExp = (leadLetter[3] || '').trim() || answerVal.trim();
      return { answerIdx: idx, expText: cleanedExp, hint };
    }
  }

  return {
    answerIdx: resolveAnswerIndex(answerVal, opts),
    expText: answerVal.trim(),
    hint,
  };
}

export function promoteCheckpointActivitiesToMcqs(
  blocks: NormalizedMicroBlock[],
  inlineMcqCounter: { count: number } = { count: 0 }
): NormalizedMicroBlock[] {
  const out: NormalizedMicroBlock[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const curr = blocks[i];
    const kind = curr.k.toLowerCase();

    if ((kind === 'activity' || kind === 'callout' || kind === 'p' || kind === 'para') && curr.t) {
      const parsed = parseInlineMcqFromText(curr.t);
      if (parsed) {
        const next = blocks[i + 1];
        let answerIdx = 0;
        let expBlocks: NormalizedMicroBlock[] = [];
        let hint: string | undefined;
        let consumedNext = false;

        if (next && next.k.toLowerCase() === 'reveal') {
          const revInfo = parseAnswerAndExplanationFromReveal(next, parsed.opts);
          if (revInfo) {
            answerIdx = revInfo.answerIdx;
            if (revInfo.expText) {
              expBlocks = [{ k: 'p', t: revInfo.expText }];
            }
            hint = revInfo.hint;
            consumedNext = true;
          }
        }

        const mcqNum = ++inlineMcqCounter.count;
        const qId = curr.id || `s1-q-${String(mcqNum).padStart(2, '0')}`;
        const topic =
          curr.sub ||
          (consumedNext && next?.sub
            ? next.sub.replace(/\s*hint\s+and\s+solution\s*$/i, '').trim()
            : undefined) ||
          'Checkpoint';

        const stim: NormalizedMicroBlock[] = [];
        if (parsed.stem) {
          stim.push({ k: 'p', t: parsed.stem });
        }

        out.push({
          id: qId,
          k: 'mcq',
          sub: curr.sub,
          c: curr.c,
          mcq: {
            id: qId,
            stim,
            opts: parsed.opts,
            a: answerIdx,
            expBlocks,
            ...(hint ? { hint } : {}),
            topic,
          },
        });

        if (consumedNext) {
          i++;
        }
        continue;
      }
    }

    out.push(curr);
  }
  return out;
}

