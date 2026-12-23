import { NextResponse } from 'next/server';

export async function GET() {
  const payload = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'app.megaread.reader',
        sha256_cert_fingerprints: [],
      },
    },
  ];
  return NextResponse.json(payload, {
    status: 200,
    headers: { 'Cache-Control': 'public, max-age=3600' },
  });
}
