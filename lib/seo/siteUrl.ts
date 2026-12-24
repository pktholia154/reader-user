const DEFAULT_FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || 'mega-read';

const FALLBACK_SITE_URL = `https://${DEFAULT_FIREBASE_PROJECT_ID}.web.app`;

function normalizeOrigin(raw?: string): string {
  const candidate = raw?.trim();
  if (!candidate) return FALLBACK_SITE_URL;

  const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  try {
    const parsed = new URL(withProtocol);
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/**
 * Canonical HTTPS origin locked to NEXT_PUBLIC_SITE_URL (defaults to https://<projectId>.web.app).
 * Never returns a trailing slash.
 */
export const SITE_URL = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);

export function getSiteUrl(): string {
  return normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
}

export function getSiteOriginUrl(): URL {
  return new URL(getSiteUrl());
}

export function getCanonicalHost(): string {
  return getSiteOriginUrl().hostname.toLowerCase();
}

export function absoluteUrl(path = '/'): string {
  const base = getSiteUrl();
  if (!path || path === '/') return `${base}/`;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

/**
 * Firebase serves every Hosting site on both *.web.app and *.firebaseapp.com.
 * Requests on *.firebaseapp.com are 301-redirected to the canonical origin to prevent duplicate indexing.
 */
export function isAlternateFirebaseHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host.endsWith('.firebaseapp.com');
}

/**
 * Firebase Hosting preview channels use `<site>--<channel>-<hash>.web.app`.
 */
export function isFirebasePreviewChannelHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host.endsWith('.web.app') && host.includes('--');
}

export function isNonProdOrPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    isAlternateFirebaseHost(host) ||
    isFirebasePreviewChannelHost(host)
  );
}
