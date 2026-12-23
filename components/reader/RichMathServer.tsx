import React from 'react';
import katex from 'katex';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderKatexToHtml(tex: string, displayMode = false): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      trust: false,
      strict: false,
      throwOnError: false,
    });
  } catch {
    return escapeHtml(tex);
  }
}

function renderInlineMarkdownToHtml(plainSegment: string): string {
  let html = escapeHtml(plainSegment);
  // Inline code: `...`
  html = html.replace(
    /`([^`]+)`/g,
    '<code class="rounded bg-[var(--mr-surface-subtle)] px-1.5 py-0.5 font-mono text-[0.88em]">$1</code>'
  );
  // Bold: **...**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-[var(--mr-fg)]">$1</strong>');
  // Italic: *...* (avoid matching standalone asterisks)
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  // Preserve explicit line breaks inside prose
  html = html.replace(/\n/g, '<br />');
  return html;
}

/**
 * Renders both inline/display KaTeX math (`$...$`, `$$...$$`) and inline Markdown
 * (`**bold**`, `*italic*`, `` `code` ``) into safe HTML without corrupting LaTeX.
 */
export function renderRichInlineHtml(input: string): string {
  if (!input) return '';
  const regex = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g;
  const parts = input.split(regex);
  return parts
    .map((part) => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        return `<span class="my-2 block overflow-x-auto">${renderKatexToHtml(part.slice(2, -2).trim(), true)}</span>`;
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        return `<span class="inline-block align-baseline">${renderKatexToHtml(part.slice(1, -1).trim(), false)}</span>`;
      }
      return renderInlineMarkdownToHtml(part);
    })
    .join('');
}

/**
 * Splits prose containing inline `$...$` or display `$$...$$` LaTeX and inline Markdown
 * into React nodes with server-rendered KaTeX markup (zero KaTeX JS shipped to client).
 */
export function RichMathText({ text }: { text: string }) {
  if (!text) return null;
  const html = renderRichInlineHtml(text);
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * Strict server-side SVG sanitizer stripping scripts, foreignObject,
 * event handler attributes, and unsafe URI schemes.
 */
export function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

/**
 * Pillar 1 & 2 compliant JSON-LD @graph script with strict `\u003c` escaping.
 */
export function JsonLdGraph({ graph }: { graph: Record<string, unknown>[] }) {
  const payload = {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
