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
  title: 'About MegaRead',
  description:
    'Learn how MegaRead delivers fast, accessible digital textbooks with server-rendered KaTeX, offline reading, and interactive mastery assessments.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <PageShell
      maxWidth="narrow"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'About' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'WebPage', name: 'About MegaRead', url: absoluteUrl('/about') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'About', item: absoluteUrl('/about') },
            ],
          },
        ]}
      />

      <header className="space-y-2 pb-6 text-start">
        <Heading as="h1" scale="3xl">
          About MegaRead
        </Heading>
        <Text size="sm" tone="muted">
          Mobile-first academic publishing built for clarity, speed, and offline study.
        </Text>
      </header>

      <Divider />

      <div className="space-y-5 py-8 text-start text-[var(--mr-text-base)] leading-relaxed text-[var(--mr-fg-secondary)]">
        <p>
          MegaRead delivers published textbooks as clean server-rendered HTML with server-typeset
          KaTeX formulas, interactive simulations, and chapter mastery assessments.
        </p>
        <p>
          Every volume uses lightweight CSS monogram covers harmonized across Light, Sepia, and
          Dark modes alongside full LTR and RTL script support.
        </p>
        <p>
          Sign in to synchronize bookmarks, study notes, spaced-repetition schedules, and offline
          packs while public textbook routes remain fast, cookie-free, and fully indexable.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/categories"
          className="inline-flex min-h-11 items-center rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-accent-fg)]"
        >
          Browse Categories
        </Link>
        <Link
          href="/privacy"
          className="inline-flex min-h-11 items-center rounded-full bg-[var(--mr-surface-subtle)] px-6 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] hover:bg-[var(--mr-surface-hover)]"
        >
          Privacy Policy
        </Link>
      </div>
    </PageShell>
  );
}
