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
  title: 'Privacy Policy',
  description:
    'Cookie-free public reading, privacy-first analytics, opt-in cohort aliases, and self-serve account deletion at MegaRead.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <PageShell
      maxWidth="narrow"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Privacy' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'WebPage', name: 'MegaRead Privacy Policy', url: absoluteUrl('/privacy') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Privacy', item: absoluteUrl('/privacy') },
            ],
          },
        ]}
      />

      <header className="space-y-1.5 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          Privacy Policy
        </Heading>
        <Text size="sm" tone="muted">
          Cookie-free reading with user-controlled cloud sync.
        </Text>
      </header>

      <Divider />

      <div className="space-y-7 py-8 text-start">
        <section>
          <Heading as="h2" scale="xl">
            1. Cookie-Free Public Reading
          </Heading>
          <Text size="sm" tone="muted" className="mt-2 leading-relaxed">
            Public textbook pages, categories, and chapters require zero tracking cookies. Theme
            preferences stay strictly in local browser storage.
          </Text>
        </section>

        <section>
          <Heading as="h2" scale="xl">
            2. User-Scoped Cloud Sync
          </Heading>
          <Text size="sm" tone="muted" className="mt-2 leading-relaxed">
            When you sign in, bookmarks, study notes, quiz history, and SM-2 schedules are stored
            under your isolated user profile. Cohort leagues are opt-in and show anonymized aliases.
          </Text>
        </section>

        <section>
          <Heading as="h2" scale="xl">
            3. Self-Serve Data Controls
          </Heading>
          <Text size="sm" tone="muted" className="mt-2 leading-relaxed">
            Export your notes to Markdown or reset your local workspace anytime from{' '}
            <Link href="/account" className="font-semibold text-[var(--mr-accent)] hover:underline">
              Settings
            </Link>
            .
          </Text>
        </section>
      </div>
    </PageShell>
  );
}
