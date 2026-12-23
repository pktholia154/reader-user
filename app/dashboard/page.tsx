import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { PageShell } from '@/components/templates/PageShell';
import { DashboardHub } from '@/components/organisms/DashboardHub';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Track reading streaks, bookmarks, study notes, spaced repetition, and reading settings.',
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Dashboard' }]}
    >
      <DashboardHub />
    </PageShell>
  );
}
