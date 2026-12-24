#!/usr/bin/env node
/**
 * Automated post-deploy SEO smoke check.
 * Usage: node scripts/verify-seo.mjs https://mega-read.web.app
 */

const rawBase = process.argv[2] || process.env.NEXT_PUBLIC_SITE_URL || 'https://mega-read.web.app';
const baseUrl = rawBase.replace(/\/+$/, '');
const parsed = new URL(baseUrl);

let failures = 0;

function pass(msg) {
  console.log(`PASS  ${msg}`);
}

function fail(msg) {
  console.error(`FAIL  ${msg}`);
  failures += 1;
}

async function checkText(path) {
  const res = await fetch(`${baseUrl}${path}`, { redirect: 'follow' });
  const text = await res.text();
  return { res, text };
}

async function main() {
  console.log(`Verifying SEO endpoints for ${baseUrl}...\n`);

  // 1. Homepage HTML metadata & canonical
  try {
    const { res, text } = await checkText('/');
    if (res.status === 200) pass('GET / returned 200 OK');
    else fail(`GET / returned ${res.status}`);

    const canonicalMatch = text.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (canonicalMatch && canonicalMatch[1].startsWith(baseUrl)) {
      pass(`Canonical locked to ${canonicalMatch[1]}`);
    } else {
      fail(`Canonical tag missing or mismatched (found: ${canonicalMatch?.[1] || 'none'})`);
    }

    if (/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{40,}["']/i.test(text)) {
      pass('Meta description present');
    } else {
      fail('Meta description missing or too short');
    }

    if (/<meta[^>]+property=["']og:image["'][^>]+content=["']https?:\/\/[^"']+["']/i.test(text)) {
      pass('OpenGraph og:image present');
    } else {
      fail('OpenGraph og:image missing');
    }

    if (/application\/ld\+json/i.test(text)) {
      pass('JSON-LD structured data present');
    } else {
      fail('JSON-LD structured data missing');
    }
  } catch (err) {
    fail(`GET / failed: ${err.message}`);
  }

  // 2. robots.txt strictly points to canonical origin
  try {
    const { res, text } = await checkText('/robots.txt');
    if (res.status === 200) pass('GET /robots.txt returned 200 OK');
    else fail(`GET /robots.txt returned ${res.status}`);

    if (text.includes(`Sitemap: ${baseUrl}/sitemap.xml`)) {
      pass(`robots.txt Sitemap points to ${baseUrl}/sitemap.xml`);
    } else {
      fail(`robots.txt Sitemap does not point to ${baseUrl}/sitemap.xml`);
    }
  } catch (err) {
    fail(`GET /robots.txt failed: ${err.message}`);
  }

  // 3. sitemap.xml index returns valid XML on canonical origin
  try {
    const { res, text } = await checkText('/sitemap.xml');
    if (res.status === 200) pass('GET /sitemap.xml returned 200 OK');
    else fail(`GET /sitemap.xml returned ${res.status}`);

    if (text.includes('<sitemapindex') && text.includes(`<loc>${baseUrl}/sitemaps/`)) {
      pass('sitemap.xml contains canonical shard locations');
    } else {
      fail('sitemap.xml missing <sitemapindex> or canonical shard URLs');
    }
  } catch (err) {
    fail(`GET /sitemap.xml failed: ${err.message}`);
  }

  // 4. Default OG image returns 200 image/*
  try {
    const res = await fetch(`${baseUrl}/api/og/site`);
    const ct = res.headers.get('content-type') || '';
    if (res.status === 200 && ct.startsWith('image/')) {
      pass(`GET /api/og/site returned 200 (${ct})`);
    } else {
      fail(`GET /api/og/site returned ${res.status} (${ct})`);
    }
  } catch (err) {
    fail(`GET /api/og/site failed: ${err.message}`);
  }

  // 5. If canonical is *.web.app, check *.firebaseapp.com 301 redirect
  if (parsed.hostname.endsWith('.web.app')) {
    const firebaseAppUrl = `https://${parsed.hostname.replace(/\.web\.app$/, '.firebaseapp.com')}/`;
    try {
      const res = await fetch(firebaseAppUrl, { redirect: 'manual' });
      const loc = res.headers.get('location') || '';
      if ((res.status === 301 || res.status === 308) && loc.startsWith(baseUrl)) {
        pass(`${firebaseAppUrl} redirects (${res.status}) -> ${loc}`);
      } else {
        fail(`${firebaseAppUrl} did not 301-redirect to ${baseUrl} (status ${res.status}, location: ${loc})`);
      }
    } catch (err) {
      fail(`Redirect check for ${firebaseAppUrl} failed: ${err.message}`);
    }
  }

  console.log('');
  if (failures > 0) {
    console.error(`SEO verification finished with ${failures} failure(s).`);
    process.exit(1);
  }
  console.log('All SEO checks passed.');
}

main();
