import { NextRequest, NextResponse } from 'next/server';

const PRIVATE_PREFIXES = [
  '/dashboard',
  '/offline',
  '/library',
  '/achievements',
  '/account',
  '/auth',
];

const EDGE_REDIRECTS: Record<string, string> = {
  '/books/newtonian-mechanics-old': '/books/classical-mechanics-foundations',
  '/books/linear-algebra-v1': '/books/geometric-linear-algebra',
};

const ARCHIVED_PATHS = new Set<string>([
  '/books/legacy-thermodynamics-1998',
]);

export function middleware(req: NextRequest) {
  const { pathname, hostname } = req.nextUrl;

  // Canonical trailing-slash normalization (single-hop 301)
  if (pathname.length > 1 && pathname.endsWith('/') && !pathname.startsWith('/api/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(0, -1);
    return NextResponse.redirect(url, 301);
  }

  // Exact single-hop 301 redirect for superseded slugs
  const normalizedPath = pathname.toLowerCase();
  const redirectTarget = EDGE_REDIRECTS[normalizedPath];
  if (redirectTarget) {
    const url = req.nextUrl.clone();
    url.pathname = redirectTarget;
    return NextResponse.redirect(url, 301);
  }

  // Exact HTTP 410 Gone for retired/archived editions
  if (ARCHIVED_PATHS.has(normalizedPath)) {
    return new NextResponse(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>410 Gone · MegaRead</title></head><body style="font-family:system-ui,sans-serif;max-width:600px;margin:5rem auto;padding:0 1.5rem;color:#171a1f;background:#f8f7f3"><h1>410 Gone — Edition Permanently Archived</h1><p>This edition has been superseded in the MegaRead academic catalog.</p><p><a href="/explore">Browse Current Textbooks</a></p></body></html>`,
      {
        status: 410,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  }

  const res = NextResponse.next();

  // Staging / preview host protection (Pillar 2)
  const isNonProdHost =
    hostname.endsWith('.run.app') ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1';
  const isPrivateWorkspace = PRIVATE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isNonProdHost || isPrivateWorkspace) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // Standard security headers (preserving iframe preview compatibility)
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
