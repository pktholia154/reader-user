'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

const MATH_SPLIT_RE = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
const INLINE_MD_RE = /(\*\*[^*]+\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|`[^`\n]+`|\n)/g;

/**
 * Strips any accidental external media HTML tags (<img>, <iframe>, data:image base64)
 * so the reader enforces a strict zero-external-media policy.
 */
function stripForbiddenMedia(raw: string): string {
  return raw
    .replace(/<img\b[^>]*>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/data:image\/[a-z0-9+.-]+;base64,[A-Za-z0-9+/=]+/gi, '[media removed]');
}

function renderKatexHtml(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      output: 'html',
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return tex;
  }
}

function renderInlineMarkdownNodes(segment: string, keyPrefix: string): React.ReactNode[] {
  const parts = segment.split(INLINE_MD_RE);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part === '\n') {
      return <br key={key} />;
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={key}
          className="rounded-md bg-[var(--mr-surface-2)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--mr-fg)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={key} className="font-semibold text-[var(--mr-fg)]">
          {renderInlineMarkdownNodes(part.slice(2, -2), `${key}-b`)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export interface RichTextMathProps {
  text?: string | null;
  className?: string;
  /** When true, splits `\n\n` into separate `<p>` elements with crisp spacing */
  paragraphs?: boolean;
  paragraphClassName?: string;
}

function renderSegmentList(raw: string, keyPrefix: string): React.ReactNode[] {
  const cleaned = stripForbiddenMedia(raw);
  const segments = cleaned.split(MATH_SPLIT_RE);

  return segments.map((seg, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!seg) return null;

    if (seg.startsWith('$$') && seg.endsWith('$$') && seg.length > 4) {
      const tex = seg.slice(2, -2).trim();
      const html = renderKatexHtml(tex, true);
      return (
        <span
          key={key}
          className="my-2 block overflow-x-auto text-center"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    if (seg.startsWith('$') && seg.endsWith('$') && seg.length > 2) {
      const tex = seg.slice(1, -1).trim();
      const html = renderKatexHtml(tex, false);
      return (
        <span
          key={key}
          className="inline-block align-baseline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }

    return (
      <React.Fragment key={key}>
        {renderInlineMarkdownNodes(seg, key)}
      </React.Fragment>
    );
  });
}

/**
 * Seamless inline content renderer:
 * 1. Splits KaTeX math (`$$...$$` and `$...$`) BEFORE markdown so LaTeX internals stay intact.
 * 2. Renders math via KaTeX (`output: 'html'`, `throwOnError: false`, `strict: false`, `trust: false`).
 * 3. Parses lightweight Markdown (`**bold**`, `*italic*`, `` `code` ``, `\n`, `\n\n`) directly to React nodes.
 * 4. Blocks external media tags (`<img>`, `<iframe>`, base64 raster strings).
 */
export function RichTextMath({
  text,
  className,
  paragraphs = false,
  paragraphClassName,
}: RichTextMathProps) {
  const rendered = useMemo(() => {
    if (!text) return null;
    if (!paragraphs) {
      return renderSegmentList(text, 'rtm');
    }
    // Split on blank lines outside display math blocks
    const blocks: string[] = [];
    const mathBlocks = text.split(/(\$\$[\s\S]+?\$\$)/g);
    let buffer = '';
    for (const chunk of mathBlocks) {
      if (chunk.startsWith('$$') && chunk.endsWith('$$')) {
        buffer += chunk;
      } else {
        const splitParas = chunk.split(/\n{2,}/);
        for (let i = 0; i < splitParas.length; i++) {
          buffer += splitParas[i];
          if (i < splitParas.length - 1) {
            if (buffer.trim()) blocks.push(buffer.trim());
            buffer = '';
          }
        }
      }
    }
    if (buffer.trim()) blocks.push(buffer.trim());

    return blocks.map((para, pIdx) => (
      <p key={`p-${pIdx}`} className={paragraphClassName || 'leading-[1.44] sm:leading-[1.56]'}>
        {renderSegmentList(para, `p-${pIdx}`)}
      </p>
    ));
  }, [text, paragraphs, paragraphClassName]);

  if (!text || !rendered) return null;

  if (paragraphs) {
    return <div className={className || 'space-y-2.5 sm:space-y-3'}>{rendered}</div>;
  }

  return <span className={className}>{rendered}</span>;
}

/**
 * Pure KaTeX display formula renderer used by `formula` / `math` MicroBlocks.
 */
export function DisplayFormula({ tex, className }: { tex: string; className?: string }) {
  const html = useMemo(() => renderKatexHtml(tex, true), [tex]);
  return (
    <div
      className={`overflow-x-auto text-center ${className || ''}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
