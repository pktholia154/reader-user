import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { JsonLdGraph } from '@/components/reader/RichMathServer';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';
import { absoluteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-static';
export const revalidate = 86400;

export const metadata: Metadata = {
  title: 'Pricing & Plans',
  description:
    'Compare Free, Scholar Pro, and Institutional plans for MegaRead digital textbooks, offline book packs, and spaced-repetition mastery tools.',
  alternates: { canonical: '/pricing' },
};

const PLANS = [
  {
    name: 'Open Scholar',
    audience: 'For self-learners exploring public textbooks',
    price: '$0',
    cadence: 'Forever free',
    cta: 'Start Reading',
    href: '/categories',
    featured: false,
    features: [
      'Full access to open-catalog textbooks & KaTeX chapters',
      'Light, Sepia, and Dark themes with reading controls',
      'Practice & Exam Mode chapter assessments',
      'Up to 3 Offline Book Packs saved locally',
    ],
  },
  {
    name: 'Scholar Pro',
    audience: 'For university students and exam preparation',
    price: '$9',
    cadence: 'per month · billed annually',
    cta: 'Sign in to Upgrade',
    href: '/auth/signin',
    featured: true,
    features: [
      'Unlimited Offline Book Packs with automatic updates',
      'Cross-device cloud sync for bookmarks, notes & review queue',
      'Verifiable SVG Completion Certificates',
      'Priority guided derivations in every chapter',
    ],
  },
  {
    name: 'Institutional',
    audience: 'For university departments and cohorts',
    price: '$4',
    cadence: 'per seat / month (min. 25 seats)',
    cta: 'View Academic Specs',
    href: '/about',
    featured: false,
    features: [
      'Private faculty cohorts and syllabus curation',
      'SSO directory support and institutional billing',
      'WCAG 2.2 AA and LTR/RTL accessibility compliance',
      'Offline exam-week reliability packages',
    ],
  },
];

export default function PricingPage() {
  return (
    <PageShell
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Pricing' }]}
    >
      <JsonLdGraph
        graph={[
          { '@type': 'WebPage', name: 'MegaRead Pricing', url: absoluteUrl('/pricing') },
          { '@type': 'Offer', name: 'Scholar Pro', price: '9', priceCurrency: 'USD', url: absoluteUrl('/pricing') },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Pricing', item: absoluteUrl('/pricing') },
            ],
          },
        ]}
      />

      <header className="max-w-2xl space-y-2 pb-8 text-start">
        <Text size="xs" tone="accent" weight="semibold" className="uppercase">
          Academic Plans
        </Text>
        <Heading as="h1" scale="3xl">
          Simple pricing for independent learners and universities
        </Heading>
        <Text size="sm" tone="muted">
          Read open textbooks without friction. Upgrade when you want unlimited offline packs and cloud sync.
        </Text>
      </header>

      <Divider />

      <div className="grid gap-8 pt-8 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <section
            key={plan.name}
            className={`flex flex-col rounded-2xl p-6 text-start ${
              plan.featured ? 'bg-[var(--mr-accent-soft)]' : 'bg-[var(--mr-surface-subtle)]'
            }`}
          >
            <Text size="xs" tone="muted">
              {plan.audience}
            </Text>
            <Heading as="h2" scale="2xl" className="mt-1">
              {plan.name}
            </Heading>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold tabular-nums text-[var(--mr-fg)]">
                {plan.price}
              </span>
              <span className="text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
                {plan.cadence}
              </span>
            </div>

            <ul className="mt-6 flex-1 space-y-3 border-t border-[var(--mr-hairline)] pt-5 text-[var(--mr-text-sm)] text-[var(--mr-fg)]">
              {plan.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mr-success)]" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <Link
              href={plan.href}
              className={`mt-7 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-[var(--mr-text-sm)] font-semibold transition-opacity hover:opacity-90 ${
                plan.featured
                  ? 'bg-[var(--mr-accent)] text-[var(--mr-accent-fg)]'
                  : 'bg-[var(--mr-surface-elevated)] text-[var(--mr-fg)]'
              }`}
            >
              {plan.cta}
            </Link>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
