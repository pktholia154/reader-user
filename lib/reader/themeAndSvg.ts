import DOMPurify from 'isomorphic-dompurify';

export type ReaderTheme = 'light' | 'sepia' | 'dark';

export interface ReaderThemeTokens {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  fg: string;
  muted: string;
  grid: string;
  accent: string;
  accent2: string;
  warn: string;
  danger: string;
}

export const READER_THEME_TOKENS: Record<ReaderTheme, ReaderThemeTokens> = {
  light: {
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surface2: '#F1F5F9',
    border: '#E2E8F0',
    fg: '#0F172A',
    muted: '#64748B',
    grid: 'rgba(15, 23, 42, 0.08)',
    accent: '#4338CA',
    accent2: '#059669',
    warn: '#D97706',
    danger: '#E11D48',
  },
  sepia: {
    bg: '#F6F0E4',
    surface: '#FBF7EF',
    surface2: '#E9DEC9',
    border: '#D9CAAF',
    fg: '#261F16',
    muted: '#5F503C',
    grid: 'rgba(52, 40, 24, 0.1)',
    accent: '#4338CA',
    accent2: '#059669',
    warn: '#B45309',
    danger: '#BE123C',
  },
  dark: {
    bg: '#0B1120',
    surface: '#111827',
    surface2: '#1E293B',
    border: '#1E293B',
    fg: '#F8FAFC',
    muted: '#94A3B8',
    grid: 'rgba(226, 232, 240, 0.09)',
    accent: '#818CF8',
    accent2: '#34D399',
    warn: '#FBBF24',
    danger: '#FB7185',
  },
};

export function themeTokensToCssVars(theme: ReaderTheme): Record<string, string> {
  const t = READER_THEME_TOKENS[theme];
  return {
    '--mr-bg': t.bg,
    '--mr-surface': t.surface,
    '--mr-surface-subtle': theme === 'dark' ? '#0F172A' : theme === 'sepia' ? '#EFE7D6' : '#F8FAFC',
    '--mr-surface-2': t.surface2,
    '--mr-border': t.border,
    '--mr-hairline': t.border,
    '--mr-fg': t.fg,
    '--mr-muted': t.muted,
    '--mr-grid': t.grid,
    '--mr-accent': t.accent,
    '--mr-accent-fg': theme === 'dark' ? '#0B1120' : '#FFFFFF',
    '--mr-accent-2': t.accent2,
    '--mr-warn': t.warn,
    '--mr-danger': t.danger,
  };
}

/**
 * Builds the postMessage token payload for sandboxed HTML5 widgets.
 * Includes CSS custom properties (`--mr-*` and short `--*` aliases) for
 * `style.setProperty` plus plain keys for legacy widgets reading `tokens.bg`.
 */
export function buildIframeThemeTokens(theme: ReaderTheme): Record<string, string> {
  const t = READER_THEME_TOKENS[theme];
  const cssVars = themeTokensToCssVars(theme);
  return {
    ...cssVars,
    '--bg': t.bg,
    '--surface': t.surface,
    '--surface-2': t.surface2,
    '--border': t.border,
    '--fg': t.fg,
    '--muted': t.muted,
    '--grid': t.grid,
    '--accent': t.accent,
    '--accent2': t.accent2,
    '--warn': t.warn,
    '--danger': t.danger,
    bg: t.bg,
    surface: t.surface,
    surface2: t.surface2,
    border: t.border,
    fg: t.fg,
    muted: t.muted,
    grid: t.grid,
    accent: t.accent,
    accent2: t.accent2,
    warn: t.warn,
    danger: t.danger,
  };
}

/**
 * Injects transparent root background CSS and the `mr:theme` postMessage
 * bridge into HTML5 widget srcDoc content so both new and already-saved
 * widgets respond immediately to light, sepia, and dark theme switches.
 */
export function injectHtml5ThemeBridge(html: string): string {
  if (!html) return '';
  const bridge = `<style data-mr-theme-bridge>
html, body { background: transparent !important; }
</style>
<script data-mr-theme-bridge>
(function(){
  if (window.__MR_THEME_BRIDGE__) return;
  window.__MR_THEME_BRIDGE__ = true;
  window.addEventListener("message", function(e) {
    if (!e.data || e.data.type !== "mr:theme") return;
    var theme = e.data.theme;
    var tokens = e.data.tokens;
    var root = document.documentElement;
    root.style.colorScheme = theme === "dark" ? "dark" : "light";
    root.setAttribute("data-mr-theme", theme || "light");
    Object.entries(tokens || {}).forEach(function(entry) {
      var k = entry[0];
      var v = entry[1];
      if (k.indexOf("--") === 0 && typeof v === "string") {
        root.style.setProperty(k, v);
      }
    });
    window.__MR_THEME__ = { theme: theme, tokens: tokens };
    window.dispatchEvent(new CustomEvent("mr-theme-change", { detail: { theme: theme, tokens: tokens } }));
  });
})();
</script>`;

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}\n${bridge}`);
  }
  if (/<html[^>]*>/i.test(html)) {
    return html.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${bridge}</head>`);
  }
  return `<!DOCTYPE html><html><head>${bridge}</head><body>${html}</body></html>`;
}

/**
 * Strips light full-canvas backdrop <rect> elements and remaps dark hard-coded
 * strokes/fills (#000, #0f172a, #111827, #1e293b) for sepia and dark reading modes.
 * Sanitizes with DOMPurify SVG profile (no scripts, foreignObject, or event handlers).
 */
export function sanitizeAndThemeSvg(rawSvg: string, theme: ReaderTheme): string {
  if (!rawSvg) return '';

  const sanitized = DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed', 'image'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover', 'xlink:href', 'href'],
  });

  if (theme === 'light') {
    return sanitized;
  }

  let out = sanitized;
  const ink = theme === 'dark' ? '#F8FAFC' : '#261F16';
  const mutedInk = theme === 'dark' ? '#94A3B8' : '#5F503C';
  const lightCanvasFillRe = /#(?:fff|ffffff|f8fafc|fafafc|f1f5f9|ffffff00)|white/i;

  // Remove opaque full-canvas light <rect> backdrops (width/height >= 90% or >= 240)
  out = out.replace(/<rect\b([^>]*?)\/?>/gi, (match, attrs: string) => {
    const isFullW = /\bwidth\s*=\s*["'](?:100%|(?:[2-9]\d\d|\d{4,})(?:\.\d+)?)["']/i.test(attrs);
    const isFullH = /\bheight\s*=\s*["'](?:100%|(?:[1-9]\d\d|\d{4,})(?:\.\d+)?)["']/i.test(attrs);
    const fillMatch = attrs.match(/\bfill\s*=\s*["']([^"']+)["']/i);
    if (isFullW && isFullH && fillMatch && lightCanvasFillRe.test(fillMatch[1])) {
      return '';
    }
    return match;
  });

  // Remap dark hardcoded strokes and fills to match active reading ink
  // (preserve var(--mr-...) tokens which already adapt dynamically to theme)
  const darkHexRe = /#(?:000|000000|0f172a|111827|1e293b|18181b|0a0d14)\b|\bblack\b/gi;
  const midHexRe = /#(?:334155|475569|64748b)\b/gi;

  out = out
    .replace(/\b(stroke|fill)\s*=\s*(["'])([^"']+)\2/gi, (full, attr: string, quote: string, val: string) => {
      if (val.includes('var(')) {
        return full;
      }
      if (darkHexRe.test(val)) {
        darkHexRe.lastIndex = 0;
        return `${attr}=${quote}${ink}${quote}`;
      }
      if (midHexRe.test(val)) {
        midHexRe.lastIndex = 0;
        return `${attr}=${quote}${mutedInk}${quote}`;
      }
      return full;
    })
    .replace(/style\s*=\s*(["'])([^"']+)\1/gi, (_full, quote: string, styleStr: string) => {
      if (styleStr.includes('var(')) return `style=${quote}${styleStr}${quote}`;
      const updated = styleStr
        .replace(darkHexRe, ink)
        .replace(midHexRe, mutedInk);
      return `style=${quote}${updated}${quote}`;
    });

  return out;
}

/**
 * Generates clean, deterministic heading anchor IDs for auto-TOC navigation.
 */
export function headingAnchorId(text: string, fallbackIndex: number): string {
  const clean = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff\u0900-\u097f]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `section-${fallbackIndex + 1}`;
}

/**
 * Color-coded editorial callout tones:
 * - note (Indigo): Notes, Key Concepts, Summary callouts
 * - tip (Emerald): Study Tips, Best Practices
 * - warning (Amber): Warnings, Cautions
 * - alert (Rose): Exam Traps, Critical Alerts
 * - info (Sky): Guided Activities, Steps, Info
 * - definition (Violet): Definitions, Theorems, Formulas
 * - example (Teal): Worked Examples, Case Studies
 */
export type SemanticTone =
  | 'note'
  | 'tip'
  | 'warning'
  | 'alert'
  | 'info'
  | 'definition'
  | 'example'
  | 'pitfall'
  | 'neutral';

export function getSemanticTone(kind: string): SemanticTone {
  const k = kind.toLowerCase();
  if (k === 'exam_trap' || k === 'alert' || k === 'error') return 'alert';
  if (k === 'warn' || k === 'warning') return 'warning';
  if (k === 'tip') return 'tip';
  if (k === 'example' || k === 'case_study') return 'example';
  if (k === 'def' || k === 'definition' || k === 'theorem' || k === 'formula' || k === 'math') return 'definition';
  if (k === 'activity' || k === 'info') return 'info';
  if (k === 'note' || k === 'callout') return 'note';
  return 'neutral';
}

export function getSemanticPalette(tone: SemanticTone, theme: ReaderTheme): {
  bg: string;
  border: string;
  titleColor: string;
  bodyColor: string;
} {
  const bodyColor =
    theme === 'dark' ? '#CBD5E1' : theme === 'sepia' ? '#261F16' : '#334155';

  const pageBg = 'var(--mr-bg)';

  // Alert / Exam Trap — Rose
  if (tone === 'alert' || tone === 'pitfall') {
    if (theme === 'dark') {
      return { bg: 'rgba(251, 113, 133, 0.08)', border: 'rgba(251, 113, 133, 0.28)', titleColor: '#FB7185', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(190, 18, 60, 0.055)', border: '#E6BDB5', titleColor: '#BE123C', bodyColor };
    }
    return { bg: 'rgba(225, 29, 72, 0.055)', border: '#FECDD3', titleColor: '#BE123C', bodyColor };
  }

  // Warning — Amber
  if (tone === 'warning') {
    if (theme === 'dark') {
      return { bg: 'rgba(251, 191, 36, 0.075)', border: 'rgba(251, 191, 36, 0.28)', titleColor: '#FBBF24', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(180, 83, 9, 0.06)', border: '#E0C799', titleColor: '#B45309', bodyColor };
    }
    return { bg: 'rgba(217, 119, 6, 0.055)', border: '#FDE68A', titleColor: '#B45309', bodyColor };
  }

  // Tip — Emerald
  if (tone === 'tip') {
    if (theme === 'dark') {
      return { bg: 'rgba(52, 211, 153, 0.07)', border: 'rgba(52, 211, 153, 0.26)', titleColor: '#34D399', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(4, 120, 87, 0.05)', border: '#BBD4B6', titleColor: '#047857', bodyColor };
    }
    return { bg: 'rgba(5, 150, 105, 0.05)', border: '#A7F3D0', titleColor: '#047857', bodyColor };
  }

  // Example / Case Study — Teal
  if (tone === 'example') {
    if (theme === 'dark') {
      return { bg: 'rgba(45, 212, 191, 0.07)', border: 'rgba(45, 212, 191, 0.26)', titleColor: '#2DD4BF', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(15, 118, 110, 0.05)', border: '#B5D7D0', titleColor: '#0F766E', bodyColor };
    }
    return { bg: 'rgba(13, 148, 136, 0.05)', border: '#99F6E4', titleColor: '#0F766E', bodyColor };
  }

  // Definition / Theorem / Formula — Violet
  if (tone === 'definition') {
    if (theme === 'dark') {
      return { bg: 'rgba(167, 139, 250, 0.08)', border: 'rgba(167, 139, 250, 0.28)', titleColor: '#A78BFA', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(109, 40, 217, 0.05)', border: '#D2C5E4', titleColor: '#6D28D9', bodyColor };
    }
    return { bg: 'rgba(124, 58, 237, 0.05)', border: '#DDD6FE', titleColor: '#6D28D9', bodyColor };
  }

  // Info / Activity / Steps — Sky
  if (tone === 'info') {
    if (theme === 'dark') {
      return { bg: 'rgba(56, 189, 248, 0.07)', border: 'rgba(56, 189, 248, 0.26)', titleColor: '#38BDF8', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(3, 105, 161, 0.05)', border: '#BDD3E5', titleColor: '#0369A1', bodyColor };
    }
    return { bg: 'rgba(2, 132, 199, 0.045)', border: '#BAE6FD', titleColor: '#0369A1', bodyColor };
  }

  // Note / Key Concept — Indigo
  if (tone === 'note') {
    if (theme === 'dark') {
      return { bg: 'rgba(129, 140, 248, 0.075)', border: 'rgba(129, 140, 248, 0.28)', titleColor: '#818CF8', bodyColor };
    }
    if (theme === 'sepia') {
      return { bg: 'rgba(67, 56, 202, 0.05)', border: '#C5CCE6', titleColor: '#4338CA', bodyColor };
    }
    return { bg: 'rgba(67, 56, 202, 0.045)', border: '#C7D2FE', titleColor: '#4338CA', bodyColor };
  }

  return {
    bg: pageBg,
    border: 'var(--mr-border)',
    titleColor: 'var(--mr-fg)',
    bodyColor,
  };
}
