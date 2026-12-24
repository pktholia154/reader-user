import { ImageResponse } from 'next/og';
import { getCanonicalHost } from '@/lib/seo/siteUrl';

export const runtime = 'edge';

export async function GET() {
  const canonicalHost = getCanonicalHost();
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B1120',
          backgroundImage:
            'radial-gradient(circle at 85% 20%, rgba(83, 60, 245, 0.38), transparent 52%), radial-gradient(circle at 12% 88%, rgba(14, 165, 233, 0.22), transparent 45%)',
          padding: '64px 72px',
          color: '#F8FAFC',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '14px',
              backgroundColor: '#533CF5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              fontWeight: 800,
              letterSpacing: '-0.04em',
              color: '#FFFFFF',
            }}
          >
            MR
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em' }}>
              MegaRead
            </span>
            <span style={{ fontSize: '15px', color: '#94A3B8', letterSpacing: '0.08em' }}>
              INTERACTIVE DIGITAL TEXTBOOKS
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            Server-Rendered Textbooks, KaTeX Math & Mastery Exams
          </div>
          <div
            style={{
              fontSize: '26px',
              lineHeight: 1.4,
              color: '#CBD5E1',
            }}
          >
            Mobile-first academic library with interactive micro-blocks, offline study packs, and
            summative assessments.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.25)',
            paddingTop: '24px',
            fontSize: '19px',
            color: '#94A3B8',
          }}
        >
          <span>KaTeX Math · Interactive Simulations · Offline Study · LTR & RTL</span>
          <span style={{ color: '#A5B4FC', fontWeight: 600 }}>{canonicalHost}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    }
  );
}
