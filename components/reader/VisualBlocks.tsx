'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Code2, Compass, Globe, Music, Sparkles, Workflow, Hexagon } from 'lucide-react';
import { compilePlotExpression } from '@/lib/contract/mathPlotEval';
import type {
  NormalizedChartSpec,
  NormalizedGeoSpec,
  NormalizedPlotSpec,
} from '@/lib/reader/normalizeChapter';
import {
  buildIframeThemeTokens,
  injectHtml5ThemeBridge,
  sanitizeAndThemeSvg,
  type ReaderTheme,
} from '@/lib/reader/themeAndSvg';
import { RichTextMath } from './RichTextMath';

const SERIES_COLORS = [
  'var(--mr-accent)',
  'var(--mr-accent-2)',
  'var(--mr-warn)',
  'var(--mr-danger)',
  '#7c3aed',
  '#0284c7',
];

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) >= 1000) return n.toFixed(0);
  if (Math.abs(n) >= 10) return Number.isInteger(n) ? String(n) : n.toFixed(1);
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/* ── 1. Inline SVG (DOMPurify-sanitized + live theme adaptation) ─────────── */
export function SvgVisualBlock({
  svg,
  theme,
  title,
}: {
  svg: string;
  theme: ReaderTheme;
  title?: string;
}) {
  const cleanSvg = useMemo(() => sanitizeAndThemeSvg(svg, theme), [svg, theme]);

  return (
    <div
      className="flex justify-center overflow-x-auto rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4 [&_svg]:h-auto [&_svg]:max-w-full"
      role="img"
      aria-label={title || 'Diagram'}
      dangerouslySetInnerHTML={{ __html: cleanSvg }}
    />
  );
}

/* ── 2. Responsive SVG Chart (bar/hist/line/area/scatter/pie/radar) ──────── */
export function ChartVisualBlock({
  spec,
  title,
}: {
  spec: NormalizedChartSpec;
  title?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const { type, labels, series, xLabel, yLabel, unit } = spec;

  const w = 640;
  const h = type === 'pie' || type === 'radar' ? 300 : 280;
  const padL = 54;
  const padR = 24;
  const padT = 22;
  const padB = xLabel ? 54 : 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const allValues = series.flatMap((s) => s.values).filter(Number.isFinite);
  const rawMin = allValues.length ? Math.min(0, ...allValues) : 0;
  const rawMax = allValues.length ? Math.max(...allValues) : 10;
  const range = rawMax - rawMin || 1;
  const maxVal = rawMax === rawMin ? rawMax + 1 : rawMax * 1.1;
  const minVal = rawMin < 0 ? rawMin * 1.1 : 0;
  const span = maxVal - minVal || 1;

  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => minVal + (span * i) / tickCount);

  const legend = (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--mr-muted)]">
      {series.map((s, sIdx) => (
        <span key={s.name + sIdx} className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length] }}
            aria-hidden="true"
          />
          <span className="font-medium text-[var(--mr-fg)]">{s.name}</span>
        </span>
      ))}
      {unit && <span className="text-[var(--mr-muted)]">({unit})</span>}
    </div>
  );

  // PIE
  if (type === 'pie') {
    const vals = (series[0]?.values || []).map((v) => Math.max(0, v));
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    const cx = 170;
    const cy = 148;
    const r = 104;
    const slices = vals.reduce<
      Array<{
        d: string;
        color: string;
        label: string;
        val: number;
        pct: number;
        endAngle: number;
      }>
    >((acc, val, i) => {
      const frac = val / total;
      const start = i === 0 ? -Math.PI / 2 : acc[i - 1].endAngle;
      const end = start + frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(start);
      const y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end);
      const y2 = cy + r * Math.sin(end);
      const largeArc = frac > 0.5 ? 1 : 0;
      const d =
        frac >= 0.999
          ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
          : `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
      acc.push({
        d,
        color: SERIES_COLORS[i % SERIES_COLORS.length],
        label: labels[i] || `Slice ${i + 1}`,
        val,
        pct: Math.round(frac * 100),
        endAngle: end,
      });
      return acc;
    }, []);

    return (
      <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
        <div className="grid items-center gap-4 sm:grid-cols-[1fr_200px]">
          <svg
            viewBox="0 0 340 296"
            className="mx-auto h-auto w-full max-w-[300px]"
            role="img"
            aria-label={title || 'Pie chart'}
          >
            {slices.map((sl, i) => (
              <path
                key={i}
                d={sl.d}
                fill={sl.color}
                stroke="var(--mr-surface)"
                strokeWidth="2"
                opacity={hoverIdx === null || hoverIdx === i ? 0.94 : 0.45}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            ))}
          </svg>
          <ul className="space-y-2 text-xs tabular-nums">
            {slices.map((sl, i) => (
              <li
                key={i}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors ${
                  hoverIdx === i ? 'bg-[var(--mr-surface-2)]' : ''
                }`}
              >
                <span className="flex items-center gap-2 text-[var(--mr-fg)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: sl.color }}
                  />
                  {sl.label}
                </span>
                <span className="font-semibold text-[var(--mr-muted)]">
                  {formatNum(sl.val)} ({sl.pct}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  // RADAR
  if (type === 'radar') {
    const cx = w / 2;
    const cy = h / 2;
    const rMax = 102;
    const count = Math.max(3, labels.length);
    const angleStep = (Math.PI * 2) / count;
    const radarMax = Math.max(1, rawMax);

    const pt = (idx: number, val: number) => {
      const ang = -Math.PI / 2 + idx * angleStep;
      const dist = (Math.max(0, val) / radarMax) * rMax;
      return [cx + dist * Math.cos(ang), cy + dist * Math.sin(ang)] as const;
    };

    return (
      <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={title || 'Radar chart'}>
          {[0.25, 0.5, 0.75, 1].map((lvl) => (
            <polygon
              key={lvl}
              points={labels
                .map((_, i) => pt(i, radarMax * lvl).map((n) => n.toFixed(1)).join(','))
                .join(' ')}
              fill="none"
              stroke="var(--mr-grid)"
              strokeWidth="1"
            />
          ))}
          {labels.map((lbl, i) => {
            const [ax, ay] = pt(i, radarMax);
            const [lx, ly] = pt(i, radarMax * 1.19);
            return (
              <g key={i}>
                <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="var(--mr-grid)" strokeWidth="1" />
                <text
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fill="var(--mr-muted)"
                  fontSize="11"
                  fontWeight="500"
                >
                  {lbl}
                </text>
              </g>
            );
          })}
          {series.map((s, sIdx) => {
            const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
            const points = labels
              .map((_, i) => pt(i, s.values[i] ?? 0).map((n) => n.toFixed(1)).join(','))
              .join(' ');
            return (
              <polygon
                key={sIdx}
                points={points}
                fill={color}
                fillOpacity="0.18"
                stroke={color}
                strokeWidth="2"
              />
            );
          })}
        </svg>
        {legend}
      </div>
    );
  }

  // CARTESIAN CHARTS: bar | hist | line | area | scatter
  const nCats = Math.max(1, labels.length);
  const mapY = (val: number) => padT + plotH - ((val - minVal) / span) * plotH;
  const zeroY = mapY(Math.max(minVal, Math.min(maxVal, 0)));
  const xBand = plotW / nCats;
  const xCenter = (i: number) => padL + (i + 0.5) * xBand;
  const xPoint = (i: number) => (nCats === 1 ? padL + plotW / 2 : padL + (i / (nCats - 1)) * plotW);

  const activeValSummary =
    hoverIdx !== null
      ? `${labels[hoverIdx] ?? hoverIdx}: ` +
        series.map((s) => `${s.name} ${formatNum(s.values[hoverIdx] ?? 0)}${unit ? ` ${unit}` : ''}`).join(' · ')
      : `Range ${formatNum(rawMin)} – ${formatNum(rawMax)}${unit ? ` ${unit}` : ''}${range ? '' : ''}`;

  return (
    <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-auto w-full min-w-[320px]"
          role="img"
          aria-label={title || `${type} chart`}
        >
          {/* Horizontal grid + Y ticks */}
          {ticks.map((tv, i) => {
            const yy = mapY(tv);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={yy}
                  x2={w - padR}
                  y2={yy}
                  stroke="var(--mr-grid)"
                  strokeWidth="1"
                  strokeDasharray={i === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 8}
                  y={yy + 4}
                  textAnchor="end"
                  fill="var(--mr-muted)"
                  fontSize="10.5"
                >
                  {formatNum(tv)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="var(--mr-border)" strokeWidth="1.2" />
          <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="var(--mr-muted)" strokeWidth="1.2" />

          {/* Series */}
          {(type === 'bar' || type === 'hist') &&
            series.map((s, sIdx) => {
              const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
              const gapFactor = type === 'hist' ? 0.04 : 0.24;
              const groupW = xBand * (1 - gapFactor);
              const barW = Math.max(4, groupW / series.length - (series.length > 1 ? 2 : 0));
              return s.values.map((v, i) => {
                const bx =
                  padL +
                  i * xBand +
                  (xBand - groupW) / 2 +
                  sIdx * (groupW / series.length);
                const topY = Math.min(mapY(v), zeroY);
                const bh = Math.max(1.5, Math.abs(mapY(v) - zeroY));
                return (
                  <rect
                    key={`${sIdx}-${i}`}
                    x={bx}
                    y={topY}
                    width={barW}
                    height={bh}
                    rx={type === 'hist' ? 1 : 4}
                    fill={color}
                    opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                    className="cursor-pointer transition-opacity"
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                );
              });
            })}

          {(type === 'line' || type === 'area') &&
            series.map((s, sIdx) => {
              const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
              const pts = s.values.map((v, i) => [xPoint(i), mapY(v)] as const);
              const dLine = pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
              const dArea = `${dLine} L${pts[pts.length - 1]?.[0].toFixed(1) ?? padL},${zeroY.toFixed(1)} L${pts[0]?.[0].toFixed(1) ?? padL},${zeroY.toFixed(1)} Z`;
              return (
                <g key={sIdx}>
                  {type === 'area' && <path d={dArea} fill={color} fillOpacity="0.16" />}
                  <path
                    d={dLine}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {pts.map(([px, py], i) => (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r={hoverIdx === i ? 5 : 3.5}
                      fill={hoverIdx === i ? color : 'var(--mr-surface)'}
                      stroke={color}
                      strokeWidth="2"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverIdx(i)}
                      onMouseLeave={() => setHoverIdx(null)}
                    />
                  ))}
                </g>
              );
            })}

          {type === 'scatter' &&
            series.map((s, sIdx) => {
              const color = s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length];
              return s.values.map((v, i) => (
                <circle
                  key={`${sIdx}-${i}`}
                  cx={xPoint(i)}
                  cy={mapY(v)}
                  r={hoverIdx === i ? 6 : 4.5}
                  fill={color}
                  fillOpacity="0.88"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              ));
            })}

          {/* X labels */}
          {labels.map((lbl, i) => {
            const lx = type === 'bar' || type === 'hist' ? xCenter(i) : xPoint(i);
            const skipStep = labels.length > 10 ? Math.ceil(labels.length / 8) : 1;
            if (i % skipStep !== 0 && i !== labels.length - 1) return null;
            return (
              <text
                key={i}
                x={lx}
                y={h - padB + 18}
                textAnchor="middle"
                fill="var(--mr-muted)"
                fontSize="10.5"
              >
                {lbl.length > 14 ? `${lbl.slice(0, 12)}…` : lbl}
              </text>
            );
          })}

          {xLabel && (
            <text
              x={padL + plotW / 2}
              y={h - 10}
              textAnchor="middle"
              fill="var(--mr-fg)"
              fontSize="11"
              fontWeight="600"
            >
              {xLabel}
            </text>
          )}
          {yLabel && (
            <text
              x={14}
              y={padT + plotH / 2}
              textAnchor="middle"
              fill="var(--mr-fg)"
              fontSize="11"
              fontWeight="600"
              transform={`rotate(-90 14 ${padT + plotH / 2})`}
            >
              {yLabel}
            </text>
          )}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--mr-border)] pt-2.5 text-xs">
        <span className="font-mono text-[11px] tabular-nums text-[var(--mr-muted)]">
          {activeValSummary}
        </span>
        {series.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {series.map((s, sIdx) => (
              <span key={s.name + sIdx} className="inline-flex items-center gap-1.5 text-[var(--mr-fg)]">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: s.color || SERIES_COLORS[sIdx % SERIES_COLORS.length] }}
                />
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 3. Safe AST Multi-Curve Mathematical Plot ───────────────────────────── */
export function PlotVisualBlock({
  spec,
  title,
}: {
  spec: NormalizedPlotSpec;
  title?: string;
}) {
  const { xMin, xMax, yMin, yMax, curves, points: markerPoints, xLabel, yLabel } = spec;
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);

  const sampledCurves = useMemo(() => {
    const samples = 180;
    const step = (xMax - xMin) / (samples - 1);
    return curves.map((curve, cIdx) => {
      let fn: ((x: number) => number) | null = null;
      let err: string | null = null;
      try {
        fn = compilePlotExpression(curve.expr);
      } catch (e) {
        err = e instanceof Error ? e.message : 'Invalid expression';
      }

      const pts: Array<{ x: number; y: number | null }> = [];
      if (fn) {
        for (let i = 0; i < samples; i++) {
          const x = xMin + i * step;
          try {
            const y = fn(x);
            if (Number.isFinite(y) && Math.abs(y) < 1e5) {
              pts.push({ x, y });
            } else {
              pts.push({ x, y: null });
            }
          } catch {
            pts.push({ x, y: null });
          }
        }
      }

      return {
        ...curve,
        color: curve.color || SERIES_COLORS[cIdx % SERIES_COLORS.length],
        pts,
        err,
      };
    });
  }, [curves, xMin, xMax]);

  const w = 640;
  const h = 280;
  const padL = 50;
  const padR = 22;
  const padT = 18;
  const padB = 38;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const mapX = (x: number) => padL + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  const mapY = (y: number) => padT + plotH - ((y - yMin) / (yMax - yMin || 1)) * plotH;

  const buildPath = (pts: Array<{ x: number; y: number | null }>) => {
    const parts: string[] = [];
    let penDown = false;
    let prevY: number | null = null;
    for (const p of pts) {
      if (p.y === null || p.y < yMin - (yMax - yMin) * 0.5 || p.y > yMax + (yMax - yMin) * 0.5) {
        penDown = false;
        prevY = null;
        continue;
      }
      // Break curve at vertical asymptotes
      if (prevY !== null && Math.abs(p.y - prevY) > (yMax - yMin) * 0.85) {
        penDown = false;
      }
      const sx = mapX(p.x).toFixed(1);
      const sy = Math.max(padT - 8, Math.min(padT + plotH + 8, mapY(p.y))).toFixed(1);
      parts.push(`${penDown ? 'L' : 'M'}${sx},${sy}`);
      penDown = true;
      prevY = p.y;
    }
    return parts.join(' ');
  };

  const zeroX = xMin <= 0 && xMax >= 0 ? mapX(0) : padL;
  const zeroY = yMin <= 0 && yMax >= 0 ? mapY(0) : padT + plotH;
  const reactId = useId();
  const clipId = `plot-clip-${reactId.replace(/:/g, '')}`;
  const primaryPts = sampledCurves[0]?.pts || [];
  const activePt = scrubIdx !== null ? primaryPts[scrubIdx] : null;

  return (
    <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-auto w-full min-w-[320px]"
          role="img"
          aria-label={title || 'Function plot'}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={padL} y={padT} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Grid */}
          {[0.25, 0.5, 0.75].map((frac) => (
            <g key={frac}>
              <line
                x1={padL}
                y1={padT + plotH * frac}
                x2={w - padR}
                y2={padT + plotH * frac}
                stroke="var(--mr-grid)"
                strokeWidth="1"
              />
              <line
                x1={padL + plotW * frac}
                y1={padT}
                x2={padL + plotW * frac}
                y2={h - padB}
                stroke="var(--mr-grid)"
                strokeWidth="1"
              />
            </g>
          ))}

          {/* Plot frame */}
          <rect
            x={padL}
            y={padT}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="var(--mr-border)"
            strokeWidth="1"
          />

          {/* Principal axes */}
          <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="var(--mr-muted)" strokeWidth="1.25" />
          <line x1={zeroX} y1={padT} x2={zeroX} y2={h - padB} stroke="var(--mr-muted)" strokeWidth="1.25" />

          {/* Curves */}
          <g clipPath={`url(#${clipId})`}>
            {sampledCurves.map((c, idx) => {
              const d = buildPath(c.pts);
              if (!d) return null;
              return (
                <path
                  key={idx}
                  d={d}
                  fill="none"
                  stroke={c.color}
                  strokeWidth="2.4"
                  strokeDasharray={c.dashed ? '6 4' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Marker points */}
            {(markerPoints || []).map((pt, idx) => (
              <g key={`m-${idx}`}>
                <circle
                  cx={mapX(pt.x)}
                  cy={mapY(pt.y)}
                  r="4.5"
                  fill="var(--mr-accent)"
                  stroke="var(--mr-surface)"
                  strokeWidth="1.5"
                />
                {pt.label && (
                  <text
                    x={mapX(pt.x) + 7}
                    y={mapY(pt.y) - 6}
                    fill="var(--mr-fg)"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            ))}

            {/* Crosshair for inspected point */}
            {activePt && activePt.y !== null && (
              <g>
                <line
                  x1={mapX(activePt.x)}
                  y1={padT}
                  x2={mapX(activePt.x)}
                  y2={padT + plotH}
                  stroke="var(--mr-muted)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                {sampledCurves.map((c, idx) => {
                  const cp = scrubIdx !== null ? c.pts[scrubIdx] : null;
                  if (!cp || cp.y === null) return null;
                  return (
                    <circle
                      key={`sc-${idx}`}
                      cx={mapX(cp.x)}
                      cy={mapY(cp.y)}
                      r="4.5"
                      fill={c.color}
                      stroke="var(--mr-surface)"
                      strokeWidth="2"
                    />
                  );
                })}
              </g>
            )}
          </g>

          {/* Axis domain labels */}
          <text x={padL} y={h - 14} fill="var(--mr-muted)" fontSize="10.5">
            {formatNum(xMin)}
          </text>
          <text x={w - padR} y={h - 14} textAnchor="end" fill="var(--mr-muted)" fontSize="10.5">
            {formatNum(xMax)}
          </text>
          <text x={padL - 8} y={padT + 9} textAnchor="end" fill="var(--mr-muted)" fontSize="10.5">
            {formatNum(yMax)}
          </text>
          <text x={padL - 8} y={padT + plotH} textAnchor="end" fill="var(--mr-muted)" fontSize="10.5">
            {formatNum(yMin)}
          </text>
          {xLabel && (
            <text x={padL + plotW / 2} y={h - 12} textAnchor="middle" fill="var(--mr-fg)" fontSize="11" fontWeight="600">
              {xLabel}
            </text>
          )}
          {yLabel && (
            <text
              x={14}
              y={padT + plotH / 2}
              textAnchor="middle"
              fill="var(--mr-fg)"
              fontSize="11"
              fontWeight="600"
              transform={`rotate(-90 14 ${padT + plotH / 2})`}
            >
              {yLabel}
            </text>
          )}
        </svg>
      </div>

      {/* Curve Legend + Interactive Inspector */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mr-border)] pt-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {sampledCurves.map((c, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5 font-medium text-[var(--mr-fg)]">
              <span
                className="inline-block h-0.5 w-4 rounded-full"
                style={{ backgroundColor: c.color }}
              />
              <RichTextMath text={c.label || c.expr} />
              {c.err && (
                <span className="text-[var(--mr-danger)]">({c.err})</span>
              )}
            </span>
          ))}
        </div>

        {primaryPts.length > 0 && (
          <div className="flex items-center gap-2 text-[var(--mr-muted)]">
            <input
              type="range"
              aria-label="Inspect plot coordinate"
              min={0}
              max={primaryPts.length - 1}
              value={scrubIdx ?? Math.floor(primaryPts.length / 2)}
              onChange={(e) => setScrubIdx(Number(e.target.value))}
              className="w-28 accent-[var(--mr-accent)]"
            />
            <span className="font-mono text-[11px] tabular-nums text-[var(--mr-fg)]">
              {activePt && activePt.y !== null
                ? `(${activePt.x.toFixed(2)}, ${activePt.y.toFixed(2)})`
                : `x ∈ [${formatNum(xMin)}, ${formatNum(xMax)}]`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 4. Geo Block: Map Mode + Euclidean Geometry Mode ────────────────────── */
export function GeoVisualBlock({
  spec,
  title,
}: {
  spec: NormalizedGeoSpec;
  title?: string;
}) {
  if (spec.mode === 'map') {
    const markers = spec.markers || [];
    const routes = spec.routes || [];
    const regions = spec.regions || [];

    // Compute coordinate bounds from lat/lon or x/y
    const coords: Array<[number, number]> = [];
    for (const m of markers) {
      const lx = m.lon ?? m.lng ?? m.x;
      const ly = m.lat ?? m.y;
      if (typeof lx === 'number' && typeof ly === 'number') coords.push([lx, ly]);
    }
    for (const r of routes) {
      if (r.from) coords.push(r.from);
      if (r.to) coords.push(r.to);
      if (r.points) coords.push(...r.points);
    }
    for (const reg of regions) {
      coords.push(...reg.points);
    }

    const lons = coords.map((c) => c[0]);
    const lats = coords.map((c) => c[1]);
    const minLon = lons.length ? Math.min(...lons) - 2 : -180;
    const maxLon = lons.length ? Math.max(...lons) + 2 : 180;
    const minLat = lats.length ? Math.min(...lats) - 2 : -60;
    const maxLat = lats.length ? Math.max(...lats) + 2 : 75;

    const w = 640;
    const h = 300;
    const pad = 34;
    const mapX = (lon: number) => pad + ((lon - minLon) / (maxLon - minLon || 1)) * (w - pad * 2);
    const mapY = (lat: number) => h - pad - ((lat - minLat) / (maxLat - minLat || 1)) * (h - pad * 2);

    return (
      <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
        <div className="mb-2 text-xs font-medium text-[var(--mr-muted)]">
          <Globe className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
          {spec.scope ? `Geographic Map · ${spec.scope}` : 'Geographic Map'}
        </div>
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full min-w-[320px] rounded-lg bg-[var(--mr-bg)]" role="img" aria-label={title || 'Geographic map'}>
            {/* Subtle graticule grid */}
            {[0.2, 0.4, 0.6, 0.8].map((f) => (
              <g key={f}>
                <line x1={pad} y1={pad + f * (h - pad * 2)} x2={w - pad} y2={pad + f * (h - pad * 2)} stroke="var(--mr-grid)" strokeDasharray="3 3" />
                <line x1={pad + f * (w - pad * 2)} y1={pad} x2={pad + f * (w - pad * 2)} y2={h - pad} stroke="var(--mr-grid)" strokeDasharray="3 3" />
              </g>
            ))}

            {/* Regions */}
            {regions.map((reg, i) => (
              <polygon
                key={`reg-${i}`}
                points={reg.points.map(([x, y]) => `${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`).join(' ')}
                fill={reg.fill || 'var(--mr-accent)'}
                fillOpacity="0.14"
                stroke={reg.stroke || 'var(--mr-accent)'}
                strokeWidth="1.5"
              />
            ))}

            {/* Routes */}
            {routes.map((rt, i) => {
              const pts = rt.points || (rt.from && rt.to ? [rt.from, rt.to] : []);
              if (pts.length < 2) return null;
              const d = pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`).join(' ');
              return (
                <path
                  key={`rt-${i}`}
                  d={d}
                  fill="none"
                  stroke={rt.color || 'var(--mr-accent-2)'}
                  strokeWidth="2.2"
                  strokeDasharray={rt.dashed ? '5 4' : undefined}
                />
              );
            })}

            {/* Markers */}
            {markers.map((m, i) => {
              const lx = m.lon ?? m.lng ?? m.x;
              const ly = m.lat ?? m.y;
              if (typeof lx !== 'number' || typeof ly !== 'number') return null;
              const sx = mapX(lx);
              const sy = mapY(ly);
              return (
                <g key={`mk-${i}`}>
                  <circle cx={sx} cy={sy} r="5.5" fill={m.color || 'var(--mr-accent)'} stroke="var(--mr-surface)" strokeWidth="2" />
                  {(m.label || m.name) && (
                    <text x={sx + 9} y={sy + 4} fill="var(--mr-fg)" fontSize="11" fontWeight="600">
                      {m.label || m.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        {markers.some((m) => m.note) && (
          <ul className="mt-3 grid gap-1.5 border-t border-[var(--mr-border)] pt-2.5 text-xs text-[var(--mr-muted)] sm:grid-cols-2">
            {markers.filter((m) => m.note).map((m, i) => (
              <li key={i}>
                <strong className="text-[var(--mr-fg)]">{m.label || m.name}:</strong> {m.note}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // Euclidean mode
  const points = spec.points || [];
  const segments = spec.segments || [];
  const circles = spec.circles || [];
  const polygons = spec.polygons || [];
  const ptLookup = new Map<string, [number, number]>();
  for (const p of points) {
    if (p.id) ptLookup.set(p.id, [p.x, p.y]);
    if (p.label) ptLookup.set(p.label, [p.x, p.y]);
  }
  const resolvePt = (ref: string | [number, number]): [number, number] | null => {
    if (Array.isArray(ref)) return ref;
    return ptLookup.get(ref) || null;
  };

  const allX = points.map((p) => p.x);
  const allY = points.map((p) => p.y);
  for (const c of circles) {
    const center = resolvePt(c.center);
    const rad = c.r ?? c.radius ?? 1;
    if (center) {
      allX.push(center[0] - rad, center[0] + rad);
      allY.push(center[1] - rad, center[1] + rad);
    }
  }
  const xMin = spec.viewBox ? spec.viewBox[0] : (allX.length ? Math.min(...allX) - 1.5 : -5);
  const xMax = spec.viewBox ? spec.viewBox[0] + spec.viewBox[2] : (allX.length ? Math.max(...allX) + 1.5 : 5);
  const yMin = spec.viewBox ? spec.viewBox[1] : (allY.length ? Math.min(...allY) - 1.5 : -5);
  const yMax = spec.viewBox ? spec.viewBox[1] + spec.viewBox[3] : (allY.length ? Math.max(...allY) + 1.5 : 5);

  const w = 520;
  const h = 300;
  const pad = 28;
  const scale = Math.min((w - pad * 2) / (xMax - xMin || 1), (h - pad * 2) / (yMax - yMin || 1));
  const midX = (xMin + xMax) / 2;
  const midY = (yMin + yMax) / 2;
  const sx = (x: number) => w / 2 + (x - midX) * scale;
  const sy = (y: number) => h / 2 - (y - midY) * scale;

  return (
    <div className="rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] p-2.5 sm:rounded-xl sm:border sm:p-4">
      <div className="mb-2 text-xs font-medium text-[var(--mr-muted)]">
        <Compass className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
        Euclidean Construction
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto h-auto w-full max-w-[520px]" role="img" aria-label={title || 'Euclidean geometry diagram'}>
          {/* Polygons */}
          {polygons.map((poly, i) => {
            const verts = poly.vertices.map(resolvePt).filter((v): v is [number, number] => v !== null);
            if (verts.length < 3) return null;
            return (
              <polygon
                key={`poly-${i}`}
                points={verts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ')}
                fill={poly.fill || 'var(--mr-accent)'}
                fillOpacity="0.1"
                stroke={poly.stroke || 'var(--mr-accent)'}
                strokeWidth="2"
              />
            );
          })}

          {/* Circles */}
          {circles.map((c, i) => {
            const center = resolvePt(c.center);
            const r = (c.r ?? c.radius ?? 1) * scale;
            if (!center) return null;
            return (
              <circle
                key={`c-${i}`}
                cx={sx(center[0])}
                cy={sy(center[1])}
                r={r}
                fill={c.fill || 'none'}
                fillOpacity="0.08"
                stroke={c.color || 'var(--mr-accent-2)'}
                strokeWidth="2"
              />
            );
          })}

          {/* Segments */}
          {segments.map((seg, i) => {
            const a = resolvePt(seg.from);
            const b = resolvePt(seg.to);
            if (!a || !b) return null;
            const mx = (sx(a[0]) + sx(b[0])) / 2;
            const my = (sy(a[1]) + sy(b[1])) / 2;
            return (
              <g key={`seg-${i}`}>
                <line
                  x1={sx(a[0])}
                  y1={sy(a[1])}
                  x2={sx(b[0])}
                  y2={sy(b[1])}
                  stroke={seg.color || 'var(--mr-fg)'}
                  strokeWidth="2"
                  strokeDasharray={seg.dashed ? '5 4' : undefined}
                />
                {seg.label && (
                  <text x={mx} y={my - 7} textAnchor="middle" fill="var(--mr-muted)" fontSize="11" fontWeight="600">
                    {seg.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Points */}
          {points.map((p, i) => (
            <g key={`pt-${i}`}>
              <circle cx={sx(p.x)} cy={sy(p.y)} r="4" fill={p.color || 'var(--mr-accent)'} />
              {(p.label || p.id) && (
                <text x={sx(p.x) + 8} y={sy(p.y) - 6} fill="var(--mr-fg)" fontSize="12" fontWeight="700">
                  {p.label || p.id}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/* ── 5. Mermaid / SMILES / ABC Notation (clean preview + monospace source) ── */
function parseSimpleMermaidEdges(src: string): { nodes: string[]; edges: Array<[string, string, string?]> } {
  const nodesSet = new Set<string>();
  const edges: Array<[string, string, string?]> = [];
  const labelMap = new Map<string, string>();
  const lines = src.split('\n').map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    if (/^(flowchart|graph|sequenceDiagram|classDiagram)\b/i.test(line)) continue;
    const match = line.match(/^([A-Za-z0-9_]+)(?:\[([^\]]+)\]|\(([^)]+)\))?\s*(?:-->|->|==>)\s*(?:\|([^|]+)\|)?\s*([A-Za-z0-9_]+)(?:\[([^\]]+)\]|\(([^)]+)\))?/);
    if (match) {
      const fromId = match[1];
      const fromLbl = match[2] || match[3];
      const edgeLbl = match[4];
      const toId = match[5];
      const toLbl = match[6] || match[7];
      if (fromLbl) labelMap.set(fromId, fromLbl);
      if (toLbl) labelMap.set(toId, toLbl);
      nodesSet.add(fromId);
      nodesSet.add(toId);
      edges.push([labelMap.get(fromId) || fromId, labelMap.get(toId) || toId, edgeLbl]);
    }
  }
  const nodes = Array.from(nodesSet).map((id) => labelMap.get(id) || id);
  return { nodes, edges };
}

export function NotationVisualBlock({
  kind,
  source,
  title,
}: {
  kind: 'mermaid' | 'smiles' | 'abc';
  source: string;
  title?: string;
}) {
  const meta =
    kind === 'mermaid'
      ? { label: 'Mermaid Diagram', Icon: Workflow }
      : kind === 'smiles'
        ? { label: 'SMILES Chemical Notation', Icon: Hexagon }
        : { label: 'ABC Music Notation', Icon: Music };

  const Icon = meta.Icon;
  const mermaidGraph = useMemo(
    () => (kind === 'mermaid' ? parseSimpleMermaidEdges(source) : null),
    [kind, source]
  );

  return (
    <div className="overflow-hidden rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] sm:rounded-xl sm:border">
      <div className="flex items-center justify-between border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 text-xs sm:px-4">
        <span className="font-semibold text-[var(--mr-fg)]">
          <Icon className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px] text-[var(--mr-accent)]" aria-hidden="true" />
          {title || meta.label}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] uppercase text-[var(--mr-muted)]">
          <Code2 className="h-3 w-3" aria-hidden="true" />
          {kind}
        </span>
      </div>

      {kind === 'mermaid' && mermaidGraph && mermaidGraph.edges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--mr-border)] px-3 py-2.5 text-xs sm:px-4 sm:py-3">
          {mermaidGraph.edges.map(([from, to, edgeLbl], idx) => (
            <div key={idx} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mr-border)] bg-[var(--mr-bg)] px-2.5 py-1.5">
              <span className="font-semibold text-[var(--mr-fg)]">{from}</span>
              <span className="text-[var(--mr-accent)]">
                →{edgeLbl ? ` ${edgeLbl} →` : ''}
              </span>
              <span className="font-semibold text-[var(--mr-fg)]">{to}</span>
            </div>
          ))}
        </div>
      )}

      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-xs leading-[1.46] text-[var(--mr-fg)] sm:px-4 sm:py-3.5 sm:text-[13px] sm:leading-[1.56]">
        <code>{source}</code>
      </pre>
    </div>
  );
}

/* ── 6. Sandboxed HTML5 Widget with live postMessage Theme Sync ──────────── */
export function Html5WidgetBlock({
  html,
  theme,
  title,
  height = 360,
}: {
  html: string;
  theme: ReaderTheme;
  title?: string;
  height?: number;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const srcDoc = useMemo(() => injectHtml5ThemeBridge(html), [html]);

  const postTheme = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: 'mr:theme',
        theme,
        tokens: buildIframeThemeTokens(theme),
      },
      '*'
    );
  };

  useEffect(() => {
    postTheme();
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<{ theme?: ReaderTheme; tokens?: Record<string, string> }>).detail;
      const nextTheme = detail?.theme || theme;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        {
          type: 'mr:theme',
          theme: nextTheme,
          tokens: buildIframeThemeTokens(nextTheme),
        },
        '*'
      );
    };
    window.addEventListener('mr:themechange', onThemeChange);
    return () => window.removeEventListener('mr:themechange', onThemeChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  return (
    <div className="overflow-hidden rounded-none border-x-0 border-y border-[var(--mr-border)] bg-[var(--mr-bg)] sm:rounded-xl sm:border">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--mr-border)] bg-[var(--mr-bg)] px-3 py-2 text-xs sm:px-4">
        <span className="font-semibold text-[var(--mr-fg)]">
          <Sparkles className="me-1.5 inline-block h-3.5 w-3.5 align-[-2px] text-[var(--mr-accent)]" aria-hidden="true" />
          {title || 'Interactive Simulation'}
        </span>
        <span className="shrink-0 text-[11px] text-[var(--mr-muted)]">Interactive HTML5</span>
      </div>
      <iframe
        ref={iframeRef}
        title={title || 'Interactive Simulation'}
        sandbox="allow-scripts"
        loading="lazy"
        srcDoc={srcDoc}
        onLoad={postTheme}
        style={{ height: `${Math.max(240, height)}px`, background: 'transparent' }}
        className="w-full border-0 bg-transparent"
      />
    </div>
  );
}
