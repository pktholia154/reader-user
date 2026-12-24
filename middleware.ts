import { NextRequest, NextResponse } from 'next/server';
import {
  getCanonicalHost,
  getSiteUrl,
  isAlternateFirebaseHost,
  isNonProdOrPreviewHost,
} from '@/lib/seo/siteUrl';

const PRIVATE_PREFIXES = [
  '/dashboard',
  '/offline',
  '/library',
  '/achievements',
  '/account',
  '/auth',
];

const NON_HTML_CACHE_EXCLUDES = [
  '/api/',
  '/sitemaps/',
  '/sitemap.xml',
  '/robots.txt',
  '/manifest.webmanifest',
];

const EDGE_REDIRECTS: Record<string, string> = {
  '/books/newtonian-mechanics-old': '/books/classical-mechanics-foundations',
  '/books/linear-algebra-v1': '/books/geometric-linear-algebra',
};

const ARCHIVED_PATHS = new Set<string>([
  '/books/legacy-thermodynamics-1998',
]);

export function middleware(req: NextRequest) {
  const { pathname, search, hostname } = req.nextUrl;
  const forwardedHost = (req.headers.get('x-forwarded-host') || req.headers.get('host') || hostname)
    .split(',')[0]
    .trim()
    .split(':')[0]
    .toLowerCase();

  const canonicalOrigin = getSiteUrl();
  const canonicalHost = getCanonicalHost();
  const cleanPathname =
    pathname.length > 1 && pathname.endsWith('/') && !pathname.startsWith('/api/')
      ? pathname.slice(0, -1)
      : pathname;

  // 1. Lock canonical domain: single-hop 301 redirect from *.firebaseapp.com or www.<canonical>
  const isAlternateDomain =
    (isAlternateFirebaseHost(forwardedHost) && forwardedHost !== canonicalHost) ||
    forwardedHost === `www.${canonicalHost}`;

  if (isAlternateDomain && !pathname.startsWith('/api/')) {
    const targetPath = EDGE_REDIRECTS[cleanPathname.toLowerCase()] || cleanPathname;
    return NextResponse.redirect(`${canonicalOrigin}${targetPath}${search}`, 301);
  }

  // 2. Canonical trailing-slash normalization (single-hop 301)
  if (cleanPathname !== pathname) {
    const url = req.nextUrl.clone();
    url.pathname = cleanPathname;
    return NextResponse.redirect(url, 301);
  }

  // 3. Exact single-hop 301 redirect for superseded slugs
  const normalizedPath = pathname.toLowerCase();
  const redirectTarget = EDGE_REDIRECTS[normalizedPath];
  if (redirectTarget) {
    const url = req.nextUrl.clone();
    url.pathname = redirectTarget;
    return NextResponse.redirect(url, 301);
  }

  // 4. Exact HTTP 410 Gone for retired/archived editions
  if (ARCHIVED_PATHS.has(normalizedPath)) {
    return new NextResponse(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>410 Gone · MegaRead</title></head><body style="font-family:system-ui,sans-serif;max-width:600px;margin:5rem auto;padding:0 1.5rem;color:#171a1f;background:#f8f7f3"><h1>410 Gone — Edition Permanently Archived</h1><p>This edition has been superseded in the MegaRead academic catalog.</p><p><a href="/explore">Browse Current Textbooks</a></p></body></html>`,
      {
        status: 410,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        },
      }
    );
  }

  const res = NextResponse.next();

  // 5. Staging, preview & private route indexing protection
  const isNonProdHost = isNonProdOrPreviewHost(forwardedHost);
  const isPrivateWorkspace = PRIVATE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isNonProdHost || isPrivateWorkspace) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // 6. Edge CDN Cache-Control policy for Firebase App Hosting (Cloud CDN / Fastly edge nodes)
  const isExcludedFromHtmlCache = NON_HTML_CACHE_EXCLUDES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  if (isPrivateWorkspace) {
    res.headers.set('Cache-Control', 'private, no-store');
  } else if ((req.method === 'GET' || req.method === 'HEAD') && !isExcludedFromHtmlCache) {
    res.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  }

  // 7. Standard security headers (preserving AI Studio iframe compatibility)
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
