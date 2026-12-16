# ICONOVA — Design Resource Platform Architecture & Scalability Blueprint

## 1. Current Project Evaluation (Baseline Audit)

| Area               | Phase 1 State                                           | Phase 2 Resolution                                                                                                                         |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Data Storage**   | Static JSON (`/data/icons.json`, `/data/icons-2d.json`) | `SupabaseAssetRepository` (`lib/repositories/supabase-asset-repository.ts`) + PostgreSQL migrations `0001` & `0002`                        |
| **Search**         | `LocalAssetRepository` in-memory over JSON              | Hybrid PostgreSQL `search_assets` RPC (`tsvector` FTS + `pg_trgm` fuzzy matching + GIN indexes + keyset cursor pagination)                 |
| **Asset Binaries** | Stored inside `/public/`                                | `R2StorageAdapter` (`lib/storage/r2-storage.ts`) with SHA-256 deduplication, magic-byte validation, presigned direct uploads, and CDN URLs |
| **Bulk Imports**   | One-off script for 2D SVGs                              | Modular 7-repo importer framework (`lib/importers/`), strict `license-policy.ts` quarantine, and resumable `ImportJobRunner`               |
| **ZIP Creation**   | Client-side `JSZip`                                     | Preserved for small trays; large pack generation offloaded to Railway worker + R2 in Phase 3/5                                             |

---

## 2. Target Production Architecture

```text
Browser (Next.js App Router + React 19 + Tailwind + Zustand)
   │
   ├──► Vercel SSR & API Routes (/api/assets, /api/health)
   │       ├──► AssetRepository factory (ASSET_BACKEND=local | supabase)
   │       └──► Supabase PostgreSQL (search_assets RPC, RLS, import_jobs, quarantined_assets)
   │
   ├──► Cloudflare R2 + Custom CDN Domain (SVG, PNG, WebP, JPG, GIF, Lottie, GLB, GLTF, OBJ, FBX, STL, USDZ)
   │       └──► Direct-to-storage presigned PUT URLs (never route large binaries via Vercel functions)
   │
   └──► Railway Background Worker (optional)
           └──► ImportJobRunner + 7 GitHub Adapters (iconify, icon-db, ui-icons-hub, 3dicons, iconsouk-soft-3d, jolloficons, 3d-emoji)
```

---

## 3. Database Schema Summary

Defined in [0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql) and [0002_phase2_search_and_quarantine.sql](../supabase/migrations/0002_phase2_search_and_quarantine.sql):

- **Core Catalog**: `licenses`, `categories`, `collections`, `icons` (with `search_vector` `tsvector`, `pg_trgm` GIN indexes on `name`/`slug`, `content_hash`, `source_repo`, `original_file_path`, `commit_or_version`, `original_url`), `tags`, `icon_tags`, `asset_files`.
- **Pipeline & Governance**: `import_jobs` (`cursor_state` JSONB for crash-resumable checkpoints), `import_logs`, `quarantined_assets` (captures assets rejected for unknown or incompatible licenses).
- **Users & Telemetry**: `users`, `favorites`, `downloads`.
- **Search Function**: `public.search_assets(...)` performs weighted `websearch_to_tsquery` + `pg_trgm` `similarity()`, multi-facet filtering, sorting, and keyset cursor pagination without loading full datasets into memory.

---

## 4. Phased Implementation Roadmap

### Phase 1 — Foundation (Completed)

- Zod env validation, unified `UnifiedAsset` domain types, `AssetRepository` interface, `GET /api/assets`, `GET /api/health`, Zustand `usePlatformStore`, and server-paginated `/icons-2d`.

### Phase 2 — Database, Storage & Bulk Importers (Completed)

- `SupabaseAssetRepository` (`tsvector` + `pg_trgm` + cursor pagination) verified against 100,000 synthetic records.
- `R2StorageAdapter` supporting 12 asset formats, SHA-256 deduplication, magic-byte/size validation, retry backoff, immutable cache headers, and presigned direct upload URLs.
- Modular importer framework (`lib/importers/`) with 7 adapters (`iconify`, `icon-db`, `ui-icons-hub`, `3dicons`, `iconsouk-soft-3d`, `jolloficons`, `3d-emoji-assets-generator`), license allow/block policy + quarantine sink, and crash-resumable `ImportJobRunner`.

### Phase 3 — Enhanced Icon Tools

- Multi-color SVG customizer, React JSX generator, and worker-backed bulk ZIP exports.

### Phase 4 — 3D Expansion (Three.js / R3F)

- Lazy-loaded `@react-three/fiber` + `@react-three/drei` viewer for `.glb`/`.gltf` models.

### Phase 5 — Accounts, GSAP & Admin

- Supabase Auth, favorites, GSAP animations, and protected `/admin` dashboard (`import_jobs` & `quarantined_assets` UI).

### Phase 6 — Production Hardening

- Sitemap sharding (`generateSitemaps()`), backups, telemetry, and security audit.
