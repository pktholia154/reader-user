import React from 'react';
import { BookOpenCheck, Globe2, Sigma, WifiOff } from 'lucide-react';
import { SectionHeader } from '@/components/molecules/SectionHeader';

const FEATURES = [
  {
    icon: Sigma,
    title: 'Server-Typeset KaTeX Math',
    description: 'Crisp equations, derivations, and interactive diagrams rendered cleanly with zero layout shift.',
  },
  {
    icon: WifiOff,
    title: 'Offline Study Packs',
    description: 'Save complete textbooks locally and keep reading or reviewing chapters with zero connectivity.',
  },
  {
    icon: BookOpenCheck,
    title: 'Active Mastery Exams',
    description: 'Every chapter pairs concise reading with summative MCQs and SM-2 spaced-repetition recall.',
  },
  {
    icon: Globe2,
    title: 'Multilingual LTR & RTL',
    description: 'Native typographic support across English, Hindi, and Arabic editions with logical CSS layout.',
  },
];

export function AppFeaturesSection() {
  return (
    <section aria-labelledby="features-heading" className="space-y-6">
      <SectionHeader
        id="features-heading"
        title="Built for Deep, Distraction-Free Study"
        subtitle="Fast, accessible digital textbooks designed for mobile and desktop learners"
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feat) => {
          const Icon = feat.icon;
          return (
            <article
              key={feat.title}
              className="space-y-2.5 rounded-xl border border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] p-4 text-start"
            >
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--mr-accent-soft)] text-[var(--mr-accent)]">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-[var(--mr-text-card)] font-semibold leading-snug text-[var(--mr-fg)]">
                {feat.title}
              </h3>
              <p className="text-[var(--mr-text-xs)] leading-relaxed text-[var(--mr-muted)]">
                {feat.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
