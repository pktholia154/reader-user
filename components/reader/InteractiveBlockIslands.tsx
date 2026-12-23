'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';

export function FlashcardIsland({ frontHtml, backHtml }: { frontHtml: string; backHtml: string }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="my-6 rounded-2xl bg-[var(--mr-surface-subtle)] p-5 text-start">
      <div className="flex items-center justify-between text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
        <span className="font-semibold text-[var(--mr-accent)]">Active Recall Flashcard</span>
        <span>{flipped ? 'Answer' : 'Prompt'}</span>
      </div>

      <div
        className="mt-3 min-h-[72px] text-[var(--mr-text-base)] leading-relaxed text-[var(--mr-fg)]"
        dangerouslySetInnerHTML={{ __html: flipped ? backHtml : frontHtml }}
      />

      <div className="mt-4 flex items-center justify-between border-t border-[var(--mr-hairline)] pt-3">
        <button
          type="button"
          onClick={() => setFlipped((v) => !v)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--mr-surface)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)] shadow-[var(--mr-shadow-xs)] transition-colors hover:bg-[var(--mr-surface-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{flipped ? 'Show prompt' : 'Flip to answer'}</span>
        </button>
      </div>
    </div>
  );
}

export function RevealIsland({ promptHtml, answerHtml }: { promptHtml: string; answerHtml: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="my-6 rounded-2xl bg-[var(--mr-surface-subtle)] p-5 text-start">
      <div
        className="text-[var(--mr-text-base)] font-medium leading-relaxed text-[var(--mr-fg)]"
        dangerouslySetInnerHTML={{ __html: promptHtml }}
      />

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--mr-surface)] px-4 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)] shadow-[var(--mr-shadow-xs)] transition-colors hover:bg-[var(--mr-surface-hover)]"
      >
        {open ? (
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{open ? 'Hide explanation' : 'Reveal explanation'}</span>
      </button>

      {open && (
        <div
          className="mt-4 border-t border-[var(--mr-hairline)] pt-4 text-[var(--mr-text-sm)] leading-relaxed text-[var(--mr-fg-secondary)]"
          dangerouslySetInnerHTML={{ __html: answerHtml }}
        />
      )}
    </div>
  );
}

export function RevealPairsIsland({
  title,
  items,
}: {
  title?: string;
  items: Array<{ promptHtml: string; answerHtml: string; meta?: string }>;
}) {
  const [openSet, setOpenSet] = useState<Record<number, boolean>>({});

  const toggle = (idx: number) => {
    setOpenSet((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <section className="my-7 rounded-2xl bg-[var(--mr-surface-subtle)] p-5 text-start">
      {title && (
        <h4 className="font-display mb-4 text-[var(--mr-text-base)] font-semibold text-[var(--mr-fg)]">
          {title}
        </h4>
      )}
      <div className="divide-y divide-[var(--mr-hairline)]">
        {items.map((item, idx) => {
          const isOpen = Boolean(openSet[idx]);
          return (
            <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-3 text-start"
              >
                <span className="min-w-0 flex-1 space-y-1">
                  {item.meta && (
                    <span className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-accent)]">
                      {item.meta}
                    </span>
                  )}
                  <span
                    className="block text-[var(--mr-text-sm)] font-medium leading-relaxed text-[var(--mr-fg)]"
                    dangerouslySetInnerHTML={{ __html: item.promptHtml }}
                  />
                </span>
                <ChevronDown
                  className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--mr-muted)] transition-transform ${
                    isOpen ? 'rotate-180 text-[var(--mr-accent)]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div
                  className="mt-3 rounded-xl bg-[var(--mr-surface)] px-4 py-3 text-[var(--mr-text-sm)] leading-relaxed text-[var(--mr-fg-secondary)]"
                  dangerouslySetInnerHTML={{ __html: item.answerHtml }}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CodeCopyIsland({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy code snippet"
      className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[var(--mr-surface)] px-3 text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)] transition-colors hover:text-[var(--mr-fg)]"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[var(--mr-accent-2)]" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function Html5SimulationIsland({
  title,
  html,
  height = 360,
  caption,
}: {
  title: string;
  html: string;
  height?: number;
  caption?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const { theme } = useReader();

  const sendThemeTokens = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win || typeof document === 'undefined') return;
    const styles = getComputedStyle(document.documentElement);
    const tokens = {
      bg: styles.getPropertyValue('--mr-bg').trim(),
      surface: styles.getPropertyValue('--mr-surface').trim(),
      surface2: styles.getPropertyValue('--mr-surface-2').trim(),
      border: styles.getPropertyValue('--mr-border').trim(),
      fg: styles.getPropertyValue('--mr-fg').trim(),
      muted: styles.getPropertyValue('--mr-muted').trim(),
      accent: styles.getPropertyValue('--mr-accent').trim(),
      accent2: styles.getPropertyValue('--mr-accent-2').trim(),
    };
    win.postMessage({ type: 'mr:theme', theme, tokens }, '*');
  };

  useEffect(() => {
    sendThemeTokens();
    const listener = () => sendThemeTokens();
    window.addEventListener('mr:themechange', listener);
    return () => window.removeEventListener('mr:themechange', listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  return (
    <figure className="my-7 overflow-hidden rounded-2xl bg-[var(--mr-surface-subtle)]">
      <div className="flex items-center justify-between border-b border-[var(--mr-hairline)] px-4 py-2.5">
        <span className="text-[var(--mr-text-xs)] font-semibold text-[var(--mr-fg)]">{title}</span>
        <span className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">Interactive Explorer</span>
      </div>
      <iframe
        ref={iframeRef}
        title={title}
        sandbox="allow-scripts"
        loading="lazy"
        srcDoc={html}
        onLoad={sendThemeTokens}
        style={{ height: `${Math.max(260, height)}px` }}
        className="w-full border-0 bg-[var(--mr-surface)]"
      />
      {caption && (
        <figcaption className="border-t border-[var(--mr-hairline)] px-4 py-2.5 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function PlotInteractiveOverlay({
  points,
  xMin,
  xMax,
  yMin,
  yMax,
}: {
  points: Array<{ x: number; y: number }>;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (points.length === 0) return null;

  const active = hoverIdx !== null ? points[hoverIdx] : null;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const w = 640;
  const h = 240;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (x: number) => padL + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  const toY = (y: number) => padT + plotH - ((y - yMin) / (yMax - yMin || 1)) * plotH;

  return (
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
      <div className="flex items-center gap-2">
        <label htmlFor="plot-scrub" className="font-semibold">
          Inspect point:
        </label>
        <input
          id="plot-scrub"
          type="range"
          min={0}
          max={points.length - 1}
          value={hoverIdx ?? Math.floor(points.length / 2)}
          onChange={(e) => setHoverIdx(Number(e.target.value))}
          className="w-36 accent-[var(--mr-accent)]"
        />
      </div>
      <span className="font-semibold tabular-nums text-[var(--mr-fg)]">
        {active
          ? `x = ${active.x.toFixed(2)}, f(x) = ${active.y.toFixed(3)}`
          : `Domain [${xMin}, ${xMax}] · Range [${yMin}, ${yMax}]`}
      </span>
      {active && (
        <span className="sr-only">
          Selected coordinate x {active.x.toFixed(2)}, y {active.y.toFixed(3)} at SVG{' '}
          {Math.round(toX(active.x))}, {Math.round(toY(active.y))}
        </span>
      )}
    </div>
  );
}
