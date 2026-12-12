# Production Deployment Guide

This guide documents how to deploy **ClayDrop** (`Next.js 16.5.1` App Router, TypeScript, Tailwind CSS, interactive Three.js 3D viewer, 2D SVG Studio, and scalable Supabase + Cloudflare R2 adapters) safely across **Stage A (Immediate Launch)** and **Stage B (Large-Scale Production)**.

---

## 1. Platform Recommendation & Architecture

### Client Compute vs. Server Compute (Three.js & GSAP)

- **Three.js / React Three Fiber / Drei (`components/viewer/ViewerCanvas.tsx`)** and future **GSAP + ScrollTrigger** animations execute entirely in the **user's browser (WebGL + client JS)**. They do **not** run WebGL on your hosting server or consume server CPU.
- **ViewerCanvas** is dynamically imported with `ssr: false` inside `components/viewer/ModelViewer.tsx`, so gallery pages (`/`, `/icons`, `/icons-2d`) only load WebP/SVG thumbnails and do not download Three.js or `.glb` meshes until a user opens interactive 3D mode.
- **Actual server bottlenecks** to design for are:
  1. **Bandwidth & egress** when serving thousands of `.glb`, `.gltf`, `.png`, `.webp`, and `.zip` downloads.
  2. **Next.js 16.5.1 runtime features** enabled in `next.config.ts` (`cacheComponents: true`, `partialPrefetching: true`) and native `sharp` SVG-to-raster conversion in `app/api/export/raster/route.ts`.
  3. **Long-running batch work** (GitHub bulk repository imports and huge raster ZIP packaging).

### Platform Comparison

| Platform             | Intended Role                  | Fit for This Repo        | Notes                                                                                                                                                              |
| :------------------- | :----------------------------- | :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vercel**           | Next.js App & API Hosting      | **Primary Pick**         | Native support for Next.js 16 `cacheComponents`, `partialPrefetching`, `next/image`, `sharp`, and `vercel.json` route timeouts.                                    |
| **Cloudflare R2**    | Object Storage + CDN           | **Primary Pick**         | Built into `lib/storage/r2-storage.ts`, `lib/env.ts`, and `/api/storage/presign`. **Zero egress fees** for `.glb`, `.png`, and `.zip` assets.                      |
| **Supabase**         | PostgreSQL + Auth + RLS        | **Primary Pick**         | Powers `tsvector` FTS + `pg_trgm` fuzzy search (`supabase/migrations/0001_initial_schema.sql`, `0002_phase2_search_and_quarantine.sql`) and future auth/favorites. |
| **Railway**          | Background Workers             | **Recommended at Scale** | Runs `npm run worker:import` (`scripts/import-worker.ts`) continuously without serverless timeout limits.                                                          |
| **Render**           | Container / Worker Alternative | **Good Worker Alt**      | Viable for Dockerized Node services or background workers, but requires more setup for Next.js frontend than Vercel and sleeps on free web tiers.                  |
| **Netlify**          | Next.js Frontend Alternative   | **Runner-Up**            | Works for standard Next.js apps, though Vercel supports new Next.js 16 features (`cacheComponents`) first.                                                         |
| **Cloudflare Pages** | Edge Frontend Alternative      | **Not Recommended**      | Adapter overhead (`@cloudflare/next-on-pages` / OpenNext) and Workers size/native binary constraints conflict cleanly with `sharp` + Next.js 16 Node APIs.         |

**Recommended Multi-Service Stack:**
`Vercel (Next.js frontend & APIs)` + `Supabase (PostgreSQL & Auth)` + `Cloudflare R2 (3D/2D binaries & CDN)` + `Railway (bulk import / heavy export worker)`

**Simpler Single-Platform Starting Point:**
Start with **Vercel only** (`ASSET_BACKEND=local`). The current `public/` directory (~7.04 MB across 4,547 files) fits directly in one Vercel deployment with zero external database or storage accounts required.

---

## 2. Deployment Readiness Audit Findings

Issues identified and addressed during repo inspection:

1. **`sharp` dependency placement (`package.json`)**: Moved `sharp` from `devDependencies` to `dependencies` so `NODE_ENV=production` / `--omit=dev` builds (Railway, Render, Docker) never strip native `sharp` binaries needed by `/api/export/raster`.
2. **Cache & security headers (`vercel.json`)**: Added `Cache-Control: public, max-age=31536000, immutable` for `/models/(.*)` alongside `/previews/(.*)`, `/downloads/(.*)`, and `/icons-2d/(.*\.svg)`, plus `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`.
3. **Custom CDN remote images (`next.config.ts`)**: Kept `**.r2.dev` and `**.r2.cloudflarestorage.com` and automatically allow the hostname configured in `NEXT_PUBLIC_CDN_URL`.
4. **In-memory bulk export jobs (`lib/export/export-jobs.ts`)**: `exportJobs` currently uses an in-memory `Map`. Small SVG/JSON jobs complete synchronously in `POST /api/export/zip`, whereas multi-instance serverless polling (`GET /api/export/jobs/[id]`) requires moving job state + archives to Supabase/R2 or Railway in Stage B.

---

## 3. Environment Variables Reference

All variables are validated in `lib/env.ts` and templated in `.env.example`. Never prefix secrets (`SUPABASE_SERVICE_ROLE_KEY`, `R2_SECRET_ACCESS_KEY`, `WORKER_SHARED_SECRET`) with `NEXT_PUBLIC_`.

| Variable                        | Scope       | Stage                        | Purpose                                                                                       |
| :------------------------------ | :---------- | :--------------------------- | :-------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Public      | A & B                        | Canonical URL for SEO metadata, `sitemap.xml`, and attribution snippets                       |
| `NEXT_PUBLIC_SITE_NAME`         | Public      | A & B                        | Display brand name (default: `ClayDrop`)                                                      |
| `ASSET_BACKEND`                 | Server      | A (`local`) / B (`supabase`) | Selects local JSON catalog vs. Supabase PostgreSQL repository                                 |
| `NEXT_PUBLIC_CDN_URL`           | Public      | B                            | Public CDN origin serving `/previews`, `/models`, `/icons-2d`, e.g. `https://cdn.example.com` |
| `NEXT_PUBLIC_SUPABASE_URL`      | Public      | B                            | Supabase project API URL                                                                      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public      | B                            | Supabase anon key (safe with RLS enabled)                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server Only | B                            | Service role key for server search/import inserts (never expose to client)                    |
| `R2_ACCOUNT_ID`                 | Server Only | B                            | Cloudflare account ID for S3-compatible endpoint                                              |
| `R2_ACCESS_KEY_ID`              | Server Only | B                            | R2 API token access key                                                                       |
| `R2_SECRET_ACCESS_KEY`          | Server Only | B                            | R2 API token secret key                                                                       |
| `R2_BUCKET_NAME`                | Server Only | B                            | R2 bucket name (default: `icon-platform-assets`)                                              |
| `R2_PUBLIC_BASE_URL`            | Server Only | B                            | Public base URL paired with R2 objects                                                        |
| `WORKER_SHARED_SECRET`          | Server Only | B                            | Shared bearer header (`x-worker-secret`) for `/api/storage/presign`                           |

---

## 4. Stage A — Immediate Launch (Local JSON Mode on Vercel)

1. **Push repository to GitHub** (`.gitignore` already excludes `node_modules`, `.next`, `.env*`, and `/vendor`).
2. **Import into Vercel**:
   - Framework Preset: **Next.js**
   - Install Command: `npm install`
   - Build Command: `npm run build`
3. **Configure Vercel Environment Variables**:
   ```env
   NEXT_PUBLIC_SITE_URL=https://your-project.vercel.app
   NEXT_PUBLIC_SITE_NAME=ClayDrop
   ASSET_BACKEND=local
   ```
4. **Deploy** and run the smoke tests in Section 7.
5. **Custom Domain (Optional)**: Add your apex/www domain in Vercel **Settings -> Domains**, update `NEXT_PUBLIC_SITE_URL` to match, and redeploy so canonical URLs and `sitemap.xml` update.

---

## 5. Stage B — Scale Mode (Supabase + Cloudflare R2 + Railway)

When growing beyond local JSON / `public/` (~1,000+ high-poly `.glb`, `.gltf`, or zip packs), move binaries to Cloudflare R2 and metadata to Supabase:

### Step 1: Supabase PostgreSQL Setup

1. Create a Supabase project.
2. Apply the SQL migrations in order via Supabase SQL Editor or CLI:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_phase2_search_and_quarantine.sql`
3. Verify RLS policies are active on public tables and `pg_trgm` / `tsvector` indexes were created cleanly.
4. Set `ASSET_BACKEND=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel (Serverless) and Railway (Worker).

### Step 2: Cloudflare R2 Bucket, CDN & CORS

1. Create a Cloudflare R2 bucket (e.g. `icon-platform-assets`).
2. Create an R2 API Token with **Object Read & Write** scoped to that bucket.
3. Attach a custom CDN subdomain (e.g. `https://cdn.yourdomain.com`) or enable the managed `r2.dev` domain, and set both `R2_PUBLIC_BASE_URL` and `NEXT_PUBLIC_CDN_URL` to that HTTPS URL.
4. Configure **Bucket CORS Policy** so browsers and the Three.js `ModelViewer` can fetch `.glb`/`.gltf` textures and direct presigned uploads work:
   ```json
   [
     {
       "AllowedOrigins": [
         "https://yourdomain.com",
         "https://*.vercel.app",
         "http://localhost:3000"
       ],
       "AllowedMethods": ["GET", "HEAD", "PUT"],
       "AllowedHeaders": ["*"],
       "ExposeHeaders": ["ETag", "Content-Length", "Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
5. Store immutable assets in R2 with `Cache-Control: public, max-age=31536000, immutable` (the default used by `lib/storage/r2-storage.ts`). Never proxy large `.glb` files through Vercel API functions.

### Step 3: Railway Background Worker

1. Deploy a Node service on **Railway** pointing to the same GitHub repository.
2. Set Start Command to run batch imports or scheduled maintenance:
   ```bash
   npm run worker:import -- --source=<source-id> --batch-size=100
   ```
3. Configure the Stage B server environment variables (`ASSET_BACKEND=supabase`, Supabase service role key, R2 credentials, `WORKER_SHARED_SECRET`).
4. Validate real cloud integrations before bulk importing:
   ```bash
   npm run validate:live
   ```

---

## 6. Local Verification Before Deploying

Run all quality gates locally before pushing to production:

```bash
npx prettier --check .
npm run lint
npx tsc --noEmit
npm test
npm run build
```

---

## 7. Post-Deploy Smoke Tests

Replace `https://your-domain.com` with your deployed URL and verify all endpoints return HTTP `200` with valid payloads:

```bash
BASE="https://your-domain.com"

curl -fsS "$BASE/api/health"
curl -fsS "$BASE/api/assets?dimension=3d&format=glb" | head -c 500
curl -fsSI "$BASE/models/rocket.glb"
curl -fsS "$BASE/icons/rocket" | grep -q "Interactive 3D" && echo "3D Detail OK"
curl -fsS "$BASE/icons-2d/0-circle" > /dev/null && echo "2D Detail OK"
curl -fsS "$BASE/sitemap.xml" | head -n 20
curl -fsS "$BASE/robots.txt"
```
