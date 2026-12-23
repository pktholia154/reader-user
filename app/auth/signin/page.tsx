'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { useReader } from '@/components/providers/ReaderProvider';
import { PageShell } from '@/components/templates/PageShell';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { Divider } from '@/components/atoms/Primitives';

/**
 * WCAG 2.2 SC 3.3.8 Accessible Authentication:
 * - Zero cognitive puzzle/CAPTCHA gates
 * - Paste, password-manager autofill, and passkey (`webauthn`) friendly inputs
 * - Single-tap OAuth sign-in
 */
export default function SignInPage() {
  const { user, signInGoogle, updatePreferences } = useReader();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [localName, setLocalName] = useState('');

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInGoogle();
      router.push('/dashboard');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not complete Google sign-in. You can still study in local mode.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleQuickLocalContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = localName.trim() || email.split('@')[0] || 'Scholar';
    await updatePreferences({ displayName: cleanName });
    router.push('/dashboard');
  };

  return (
    <PageShell
      maxWidth="narrow"
      LinkComponent={Link}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Sign In' }]}
    >
      <div data-nosnippet className="mx-auto max-w-md space-y-7 py-4 text-start">
        <header className="space-y-1.5">
          <Heading as="h1" scale="3xl">
            Sign in
          </Heading>
          <Text size="sm" tone="muted">
            Sync bookmarks, study notes, and offline preferences across devices.
          </Text>
        </header>

        {user ? (
          <div className="space-y-4 rounded-2xl bg-[var(--mr-surface-subtle)] p-5">
            <Text size="sm" weight="semibold">
              Signed in as {user.email || user.displayName}
            </Text>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-accent-fg)]"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[var(--mr-accent)] px-6 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Signing in...' : 'Continue with Google'}
            </button>

            {error && (
              <p role="alert" className="text-[var(--mr-text-xs)] font-medium text-[var(--mr-danger)]">
                {error}
              </p>
            )}

            <Divider />

            <form onSubmit={handleQuickLocalContinue} className="space-y-4">
              <Text size="xs" tone="muted" weight="semibold" className="uppercase">
                Or continue with local device profile
              </Text>

              <div>
                <label
                  htmlFor="signin-email"
                  className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]"
                >
                  Email (autofill & passkey supported)
                </label>
                <input
                  id="signin-email"
                  name="username"
                  type="email"
                  autoComplete="username webauthn"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="mt-1.5 min-h-11 w-full rounded-xl bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg)] placeholder:text-[var(--mr-muted)] focus:bg-[var(--mr-surface-elevated)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="signin-name"
                  className="block text-[var(--mr-text-xs)] font-semibold text-[var(--mr-muted)]"
                >
                  Display Name
                </label>
                <input
                  id="signin-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1.5 min-h-11 w-full rounded-xl bg-[var(--mr-surface-subtle)] px-3.5 text-[var(--mr-text-sm)] text-[var(--mr-fg)] placeholder:text-[var(--mr-muted)] focus:bg-[var(--mr-surface-elevated)] focus:ring-2 focus:ring-[var(--mr-focus-ring)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--mr-surface-subtle)] px-5 text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)] transition-colors hover:bg-[var(--mr-surface-hover)]"
              >
                Continue Locally
              </button>
            </form>

            <div className="flex items-start gap-2.5 pt-2 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mr-success)]" aria-hidden="true" />
              <p>
                Public textbook reading requires no account. You can paste credentials or use any password manager or passkey.
              </p>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
