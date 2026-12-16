# Deployment Guide (Vercel + Supabase + Cloudflare R2)

## 1. Prerequisites

- **Vercel** account connected to your Git repository
- **Supabase** project (PostgreSQL + Auth)
- **Cloudflare R2** bucket with a public custom CDN domain (e.g. `https://cdn.yourdomain.com`)
- _(Optional)_ **Railway** worker for bulk repository imports

---

## 2. Environment Variables (`.env.local` / Vercel)

Copy `.env.example` to `.env.local` for local runs. **Never prefix secret keys with `NEXT_PUBLIC_`.**

| Variable                        | Visibility                 | Purpose                                                           |
| ------------------------------- | -------------------------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Public                     | Canonical site URL for SEO, sitemap, and attribution links        |
| `NEXT_PUBLIC_SITE_NAME`         | Public                     | Brand name (`ICONOVA`)                                            |
| `NEXT_PUBLIC_CDN_URL`           | Public                     | Public Cloudflare R2 custom CDN base URL                          |
| `ASSET_BACKEND`                 | Server                     | `local` (Phase 1 JSON) or `supabase` (Phase 2 PostgreSQL)         |
| `NEXT_PUBLIC_SUPABASE_URL`      | Public                     | Supabase project URL (`https://<ref>.supabase.co`)                |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public                     | Supabase publishable anon key (safe with RLS enabled)             |
| `SUPABASE_SERVICE_ROLE_KEY`     | **Secret (Server/Worker)** | Used only by `SupabaseImportMetadataSink` & worker scripts        |
| `R2_ACCOUNT_ID`                 | **Secret (Server/Worker)** | Cloudflare account ID for S3 API endpoint                         |
| `R2_ACCESS_KEY_ID`              | **Secret (Server/Worker)** | R2 API token access key                                           |
| `R2_SECRET_ACCESS_KEY`          | **Secret (Server/Worker)** | R2 API token secret key                                           |
| `R2_BUCKET_NAME`                | Server                     | R2 bucket name (default: `icon-platform-assets`)                  |
| `R2_PUBLIC_BASE_URL`            | Server                     | Public R2 CDN base URL returned in `uploadResult.cdnUrl`          |
| `WORKER_SHARED_SECRET`          | **Secret (Server/Worker)** | Shared secret for authenticating optional Railway worker webhooks |

---

## 3. Connecting Real Supabase

1. Create a Supabase project and copy Project URL, `anon` key, and `service_role` key.
2. Apply migrations **in order** via Supabase CLI or SQL Editor:
   - [0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql)
   - [0002_phase2_search_and_quarantine.sql](../supabase/migrations/0002_phase2_search_and_quarantine.sql)
3. Verify extensions `pgcrypto` and `pg_trgm` are enabled and `public.search_assets` RPC exists.
4. Set `ASSET_BACKEND=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (and Vercel).
5. Promote your admin account in `public.users`:
   ```sql
   update public.users set role = 'admin' where email = 'you@yourdomain.com';
   ```

---

## 4. Connecting Real Cloudflare R2

1. Create an R2 bucket (e.g. `icon-platform-assets`).
2. Attach a custom domain (e.g. `cdn.yourdomain.com`) with an immutable cache rule (`Cache-Control: public, max-age=31536000, immutable`).
3. Configure **CORS** on the bucket so direct-to-storage presigned `PUT` uploads, SVG fetches, 512px PNG exports, and 3D model loading work:
   ```json
   [
     {
       "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
       "AllowedMethods": ["GET", "HEAD", "PUT"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 86400
     }
   ]
   ```
4. Create an R2 API token with **Object Read & Write** scoped to `icon-platform-assets` and set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL`, and `NEXT_PUBLIC_CDN_URL`.

> **Upload Rule**: Never proxy large binary files (PNGs, GLB/GLTF, FBX, USDZ) through Vercel serverless functions. Use `R2StorageAdapter.createDirectUploadUrl(...)` for browser direct uploads or run `ImportJobRunner` from a CLI/Railway worker.

---

## 5. Vercel Deployment & Local Verification

```bash
cp .env.example .env.local
npm install
npm test        # Runs Vitest suite (Supabase 100k mock, R2 mock, 7 adapters, job recovery)
npm run lint    # ESLint checks
npm run build   # Next.js TypeScript + production build
```
