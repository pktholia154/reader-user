import { NextResponse } from 'next/server';

export async function GET() {
  const payload = {
    applinks: {
      apps: [],
      details: [
        {
          appIDs: ['MEGAREAD.app.megaread.reader'],
          components: [
            { '/': '/books/*' },
            { '/': '/subjects/*' },
            { '/': '/authors/*' },
          ],
        },
      ],
    },
  };
  return NextResponse.json(payload, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
