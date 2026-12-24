# Production Auto-Publish & SEO Guide (`mega-read.web.app`)

MegaRead runs on **Next.js 15 App Router** with server-rendered textbook chapters, KaTeX math, dynamic OpenGraph images (`/api/og/site`, `/api/og/book/[slug]`), sharded XML sitemaps (`/sitemap.xml`, `/sitemaps/*`), and edge canonical enforcement (`middleware.ts`).

---

## 1. AI Studio → GitHub → Firebase `.web.app` (Auto-Publish)

### Step A — Push to GitHub & Lock Dependencies
1. Click **Push to GitHub** from AI Studio to sync this repository to GitHub.
2. Clone the repo locally once and commit `package-lock.json` so GitHub Actions uses deterministic `npm ci`:
   ```bash
   npm install
   git add package-lock.json
   git commit -m "chore: lock npm dependencies for CI"
   git push origin main
   ```
3. Keep `.env` / `.env.local` out of Git (already enforced in `.gitignore`).

### Step B — Link Firebase Auto-Deploy (Choose One)

**Option 1 — Firebase Hosting Web Frameworks + GitHub Actions (`.web.app`, pre-wired)**
1. Run once locally to mint the GitHub deploy secret automatically:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init hosting:github
   ```
   Select project **`mega-read`** and keep the existing `.github/workflows/firebase-hosting-merge.yml` and `.github/workflows/firebase-hosting-pull-request.yml`.
2. Verify the service account secret name in **GitHub Repo → Settings → Secrets and variables → Actions → Secrets** is `FIREBASE_SERVICE_ACCOUNT_MEGA_READ` (or update the secret name in both workflow files).

**Option 2 — Firebase App Hosting (Recommended for Next.js SSR/ISR + Cloud Secret Manager)**
1. In **Firebase Console → Build → App Hosting → Get Started**, connect your GitHub repository and `main` branch.
2. `apphosting.yaml` is already configured with `NEXT_PUBLIC_SITE_URL=https://mega-read.web.app` and runtime-only secrets for `GEMINI_API_KEY` and `REVALIDATE_WEBHOOK_SECRET`.
3. Store server-only secrets in Cloud Secret Manager:
   ```bash
   firebase apphosting:secrets:set GEMINI_API_KEY
   firebase apphosting:secrets:set REVALIDATE_WEBHOOK_SECRET
   ```
   > **Security rule:** Never put `GEMINI_API_KEY` in `NEXT_PUBLIC_*` variables or client code.

### Step C — Configure GitHub Actions Variables & Secrets
In **GitHub Repo → Settings → Secrets and variables → Actions**:
- **Variables (public):**
  - `NEXT_PUBLIC_SITE_URL` = `https://mega-read.web.app` (or your custom domain)
  - `NEXT_PUBLIC_FIREBASE_PROJECT_ID` = `mega-read`
  - `NEXT_PUBLIC_FIREBASE_DATABASE_ID` = `ai-studio-9c66fc58-2215-4488-9bbd-6c9a27a2483e`
  - `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` = `<token from Google Search Console>`
- **Secrets:**
  - `FIREBASE_SERVICE_ACCOUNT_MEGA_READ` (created by `firebase init hosting:github`)
  - `NEXT_PUBLIC_FIREBASE_API_KEY` (optional override; defaults to `lib/firebase/config.ts`)

Every push to `main` runs: **TypeScript check → ESLint → Next.js build → Firebase `.web.app` deploy → Automated SEO smoke test (`scripts/verify-seo.mjs`)**. Pull requests automatically receive a 7-day preview URL with `X-Robots-Tag: noindex, nofollow`.

---

## 2. SEO-First Verification Checklist

- **Canonical domain lock:** `lib/seo/siteUrl.ts` resolves every `<link rel="canonical">`, `og:url`, `og:image`, `robots.txt`, `sitemap.xml`, and JSON-LD URL strictly to `NEXT_PUBLIC_SITE_URL` (`https://mega-read.web.app`).
- **No duplicate `.firebaseapp.com` indexing:** `middleware.ts` issues a single-hop **301 redirect** from `mega-read.firebaseapp.com` (and `www.`) to `https://mega-read.web.app`, and injects `X-Robots-Tag: noindex, nofollow` on preview channels (`--*.web.app`), `.run.app`, and private routes.
- **Google Search Console:**
  1. Add `https://mega-read.web.app` as a **URL-prefix property** in Google Search Console.
  2. Choose **HTML tag** verification, copy the `content="..."` token, and save it as `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in GitHub Variables (or `apphosting.yaml`).
  3. After deployment, verify ownership and submit `https://mega-read.web.app/sitemap.xml`.
- **Manual smoke test anytime:**
  ```bash
  npm run seo:verify -- https://mega-read.web.app
  ```
