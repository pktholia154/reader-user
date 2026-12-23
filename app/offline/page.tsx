import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getPublishedBooks } from '@/lib/data/catalog-service';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { OfflineVaultHub } from '@/components/organisms/OfflineVaultHub';

export const metadata: Metadata = {
  title: 'Offline Library',
  description: 'Manage your downloaded MegaRead textbook packs for instant offline reading.',
  robots: { index: false, follow: false },
};

export default async function OfflinePage() {
  const books = await getPublishedBooks();

  return (
    <PageShell
      maxWidth="medium"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Offline' }]}
    >
      <header className="mb-7 space-y-1 text-start">
        <Heading as="h1" scale="3xl">
          Offline Library
        </Heading>
        <Text size="sm" tone="muted">
          Keep your favorite editions saved on this device for zero-signal study.
        </Text>
      </header>

      <OfflineVaultHub books={books} />
    </PageShell>
  );
}
