# Production Firebase App Hosting & SEO Guide (`graspo-85b59`)

This app is configured for **Firebase App Hosting** (Cloud Run + global CDN edge nodes) with **Next.js 15 App Router**, **Firestore named database `graspo1` (`us-central1`)**, **CDN edge caching**, and **hourly ISR + build-time static pre-rendering**.

---

## 1. Architecture Highlights (Zero Unnecessary Cloud Run / Firestore Hits)

- **CDN Edge Caching (`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`):**
  Applied via both `next.config.ts` and `middleware.ts` on all public SSR/ISR routes (`/`, `/categories`, `/explore`, `/search`, `/subjects/*`, `/books/*`, `/authors/*`, `/about`, `/pricing`, `/privacy`, `/terms`). Repeat visitors hit regional CDN edge nodes (including Indian CDN PoPs) for 1 hour—and serve stale-while-revalidate for 24 hours—without waking Cloud Run or reading Firestore.
- **Private Route Protection:**
  Authenticated workspaces (`/dashboard`, `/offline`, `/library`, `/achievements`, `/account`, `/auth`) emit `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`.
- **Pre-rendering & Hourly ISR:**
  - Rarely changing pages (`/about`, `/pricing`, `/privacy`, `/terms`) are statically pre-rendered at build time (`force-static`, daily revalidate).
  - Catalog, subject, author, book, and chapter routes pre-render known slugs via `generateStaticParams()` and revalidate hourly (`revalidate = 3600`) with `dynamicParams = true` for newly published content.
  - Firestore REST queries and Storage fetches in `lib/data/catalog-service.ts` cache for 1 hour (`revalidate: 3600`) and support instant webhook purging via `/api/internal/revalidate`.

---

## 2. Deploy via Firebase App Hosting (AI Studio → GitHub → Live)

1. **Push to GitHub & lock dependencies:**
   Push from AI Studio to GitHub, then run `npm install` once locally and commit `package-lock.json`.
2. **Create Firebase App Hosting Backend (`graspo-85b59`):**
   - Open **Firebase Console → Project `graspo-85b59` → Build → App Hosting → Get Started**.
   - Select your preferred primary region (e.g., **`asia-east1`** or nearest available App Hosting region; global CDN PoPs in India automatically cache responses at the edge).
   - Connect your GitHub repo and **`main`** branch. Every push to `main` automatically builds and rolls out via `apphosting.yaml`.
3. **Optional — Enable server-only secrets in Cloud Secret Manager:**
   ```bash
   firebase login
   firebase use graspo-85b59
   firebase apphosting:secrets:set GEMINI_API_KEY
   firebase apphosting:secrets:set REVALIDATE_WEBHOOK_SECRET
   ```
   Then uncomment their entries in `apphosting.yaml` and push to `main`. *(Never expose `GEMINI_API_KEY` in `NEXT_PUBLIC_*` client env variables.)*
4. **Lock your canonical domain:**
   - Once App Hosting creates your backend URL (e.g. `https://<backend>--graspo-85b59.<region>.hosted.app`) or you attach a custom domain, set `NEXT_PUBLIC_SITE_URL` in `apphosting.yaml` to that exact HTTPS origin (no trailing slash).
5. **Deploy Firestore rules to the `graspo1` (`us-central1`) database:**
   ```bash
   npm run deploy:rules
   ```

---

## 3. Google Search Console & Automated Verification

1. Add your canonical `NEXT_PUBLIC_SITE_URL` as a **URL-prefix property** in Google Search Console.
2. Choose **HTML tag** verification, copy the `content="..."` token into `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` inside `apphosting.yaml`, and push to `main`.
3. Submit `<NEXT_PUBLIC_SITE_URL>/sitemap.xml` in Search Console.
4. Run the automated SEO + CDN header check anytime:
   ```bash
   npm run seo:verify -- https://your-live-domain
   ```
