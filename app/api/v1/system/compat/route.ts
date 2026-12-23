import { NextRequest, NextResponse } from 'next/server';

const MIN_SUPPORTED = '1.0.0';
const LATEST_VERSION = '1.2.0';

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
  }
  return 0;
}

export async function GET(req: NextRequest) {
  const platform = req.headers.get('x-platform') || 'web';
  const appVersion = req.headers.get('x-app-version') || LATEST_VERSION;

  let mode: 'ok' | 'soft_nudge' | 'force_update' = 'ok';
  if (compareSemver(appVersion, MIN_SUPPORTED) < 0) {
    mode = 'force_update';
  } else if (compareSemver(appVersion, LATEST_VERSION) < 0) {
    mode = 'soft_nudge';
  }

  return NextResponse.json(
    {
      platform,
      clientVersion: appVersion,
      minSupportedVersion: MIN_SUPPORTED,
      latestVersion: LATEST_VERSION,
      mode,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=3600',
      },
    }
  );
}
