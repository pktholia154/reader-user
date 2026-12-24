import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-static';
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms governing use of MegaRead digital textbooks, offline packs, and assessment services.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <PageShell
      maxWidth="narrow"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Terms' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'WebPage', name: 'MegaRead Terms of Service', url: absoluteUrl('/terms') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Terms', item: absoluteUrl('/terms') },
            ],
          },
        ]}
      />

      <header className="space-y-1.5 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          Terms of Service
        </Heading>
        <Text size="sm" tone="muted">
          Usage terms for MegaRead digital textbooks and study tools.
        </Text>
      </header>

      <Divider />

      <div className="space-y-5 py-8 text-start text-[var(--mr-text-sm)] leading-relaxed text-[var(--mr-muted)]">
        <p>
          MegaRead grants learners a non-exclusive license to read published digital textbooks,
          store offline study packs on personal devices, and export personal annotations for
          non-commercial educational study.
        </p>
        <p>
          Summative assessment XP, streaks, and completion certificates reflect verified
          submissions. Automated scraping or spoofing of assessment endpoints is prohibited.
        </p>
        <p>
          Subscriptions may be managed or canceled directly through your billing provider prior to
          renewal.
        </p>
      </div>
    </PageShell>
  );
}
