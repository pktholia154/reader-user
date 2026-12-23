import React from 'react';
import Link from 'next/link';
import { getPublishedBooks, getTaxonomies } from '@/lib/data/catalog-service';

export async function SeoFooter() {
  const [taxonomies, books] = await Promise.all([getTaxonomies(), getPublishedBooks()]);
  const enCats = taxonomies.find((t) => t.langCode === 'en')?.categories || [];
  const featuredBooks = books.slice(0, 6);

  return (
    <footer className="mt-10 border-t border-[var(--mr-border)] bg-[var(--mr-surface-subtle)] pb-20 md:mt-12 md:pb-12">
      <div className="mx-auto max-w-[1152px] px-[var(--mr-space-page-x)] py-8 text-start md:py-10">
        <div className="grid gap-7 sm:grid-cols-2 md:gap-10 lg:grid-cols-4">
          {/* Brand summary */}
          <div className="space-y-3">
            <Link
              href="/"
              className="font-display inline-flex items-center gap-2 text-[16px] font-bold tracking-[-0.02em] text-[var(--mr-fg)]"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--mr-accent)] font-mono text-xs font-semibold text-[var(--mr-accent-fg)]"
              >
                M
              </span>
              <span>MegaRead</span>
            </Link>
            <p className="text-[var(--mr-text-xs)] leading-relaxed text-[var(--mr-muted)]">
              Open, fast, and accessible interactive textbooks across physics, mathematics, computer science, and biochemistry.
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              {taxonomies.map((t) => (
                <Link
                  key={t.langCode}
                  href={`/subjects/${t.langCode}`}
                  className="font-medium hover:text-[var(--mr-accent)]"
                >
                  {t.nativeName || t.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Subjects */}
          <div className="space-y-2.5">
            <h2 className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
              Subjects
            </h2>
            <ul className="space-y-1.5 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              {enCats.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/subjects/en/${cat.slug}`}
                    className="transition-colors hover:text-[var(--mr-accent)]"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/subjects" className="font-medium text-[var(--mr-fg)] hover:text-[var(--mr-accent)]">
                  All Subjects Directory
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Textbooks */}
          <div className="space-y-2.5">
            <h2 className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
              Popular Editions
            </h2>
            <ul className="space-y-1.5 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              {featuredBooks.map((book) => (
                <li key={book.id}>
                  <Link
                    href={book.canonicalPath}
                    className="line-clamp-1 transition-colors hover:text-[var(--mr-accent)]"
                  >
                    {book.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform & SEO Index */}
          <div className="space-y-2.5">
            <h2 className="font-display text-[var(--mr-text-sm)] font-semibold text-[var(--mr-fg)]">
              Platform
            </h2>
            <ul className="space-y-1.5 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
              <li>
                <Link href="/categories" className="hover:text-[var(--mr-accent)]">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-[var(--mr-accent)]">
                  Search Library
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-[var(--mr-accent)]">
                  Explore Catalog
                </Link>
              </li>
              <li>
                <Link href="/offline" className="hover:text-[var(--mr-accent)]">
                  Offline Vault
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[var(--mr-accent)]">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[var(--mr-accent)]">
                  About
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--mr-accent)]">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--mr-accent)]">
                  Terms
                </Link>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-[var(--mr-accent)]">
                  XML Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mr-hairline)] pt-6 text-[var(--mr-text-xs)] text-[var(--mr-muted)]">
          <p>© {new Date().getFullYear()} MegaRead Academic Publishing. All rights reserved.</p>
          <p>WCAG 2.2 AA · Offline-Ready PWA · Multilingual LTR/RTL</p>
        </div>
      </div>
    </footer>
  );
}
