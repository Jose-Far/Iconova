# ICONOVA — Premium Free 3D & 2D Icons for Designers and Developers

**ICONOVA** is a modern design resource platform offering premium-quality 3D clay icons, 2D SVG icons, PNG assets, and future-ready design resources for developers, startups, designers, and creators.

Built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS**, **Three.js / React Three Fiber**, **Fuse.js**, and **JSZip + file-saver**.

Every curated 3D asset is free for personal and commercial use **with attribution**, and every download surface provides one-click HTML (`<a href="https://your-domain.com">Icons by ICONOVA</a>`) and plain-text credit snippets.

---

## Asset Architecture & Catalog

ICONOVA combines:

- **Curated 3D & Soft-3D Collection**: First-party `ICONOVA Original` clay/GLB assets (`assets/original/`) plus audited open-source packs (`realvjy/3dicons` CC0-1.0, `Novissium/iconsouk-soft-3d` CC BY 4.0), cataloged in `data/icons.json` and `data/sources.json`.
- **Expanding 2D SVG Ecosystem**: Thousands of permissively licensed vector icons with live SVG Studio customization, React TSX/JSX codegen, raster export, and bulk ZIP packaging.
- **Scale-Ready Backends**: Local JSON mode (`ASSET_BACKEND=local`) out of the box, with seamless Supabase PostgreSQL FTS + Cloudflare R2 CDN adapters (`ASSET_BACKEND=supabase`) for Stage B scaling.

---

## Ingestion Pipeline (`scripts/ingest.ts`)

Run the idempotent asset ingestion pipeline to normalize, deduplicate, rasterize (500×500 WebP previews + 1000px PNG downloads), extract dominant color palettes, and write `data/icons.json` + `data/sources.json`:

```bash
npm run ingest
```

Supported CLI flags:
- `--3dicons-finishes=clay,color` (extendable with `gradient,premium`)
- `--iconsouk-default-palette=cobalt` (choose which palette gets pre-rasterized to WebP/PNG; all 8 palette SVGs stay self-hosted)
- `--set=original,3dicons,iconsouk-soft-3d` (target specific sets)
- `--skip-network` (use cached downloads only)
- `--force` (re-generate all previews/PNGs)

### Adding New Source Sets or Original AI Icons
- **First-party Original icons:** Drop `.png` (and optional `.glb` + `.json` metadata) into `assets/original/` and run `npm run ingest`. They stay isolated in set `"original"` with ICONOVA Original licensing.
- **Manual overrides:** Edit `data/overrides.json` keyed by icon `slug` to override names, categories, tags, descriptions, or `featured` flags without losing changes across re-runs.
- **New third-party packs:** Add the repo to `/vendor/<repo>` (git-ignored), complete a license & redistribution check in [`docs/source-audit.md`](docs/source-audit.md), then register a new ingestor function in [`scripts/ingest.ts`](scripts/ingest.ts).

---

## Candidate Future Interactive Features (Excluded from Asset Ingestion)

The audited code libraries/generators below were intentionally **excluded** from static asset ingestion in Phase 0/1 and documented as future interactive tools:
- `wangyz1999/3d-emoji-assets-generator` (MIT + CC BY 4.0 Twemoji) — Interactive 3D Emoji Extruder (requires Twemoji attribution on export).
- `beebls/react-3d-icons` (MIT) — Real-time SVG-to-3D WebGL extrusion preview for 2D vector icons.
- `iplustsolution/otttter-icon` (MIT / Apache-2.0 + ISC/MIT + CC0) — Glossy 3D SVG filter/shader generator & optional original otter subset.

---

## How to Add New 3D Assets

1. **Create the preview WebP**: Export a `500×500` `.webp` preview and place it in:
   ```text
   public/previews/<slug>.webp
   ```
2. **Create the full-resolution PNG**: Export a `2000×2000` transparent `.png` and place it in:
   ```text
   public/downloads/<slug>.png
   ```
3. **Optional 3D GLB mesh**: Place interactive `.glb` geometry in:
   ```text
   public/models/<slug>.glb
   ```
4. **Register the asset in `/data/icons.json`**:
   ```json
   {
     "slug": "trophy",
     "name": "Trophy",
     "category": "startup",
     "tags": ["award", "winner", "milestone", "growth"],
     "description": "Soft 3D clay trophy for milestones, leaderboards, and achievements.",
     "preview": "/previews/trophy.webp",
     "png": "/downloads/trophy.png",
     "modelUrl": "/models/trophy.glb",
     "modelFormat": "glb",
     "figmaUrl": "https://www.figma.com/community",
     "author": "ICONOVA Studio",
     "license": "Attribution Required",
     "createdAt": "2026-12-12",
     "featured": true
   }
   ```
   Supported categories out of the box: `startup`, `security`, `communication`, `finance` (or add new categories in [`lib/site.ts`](lib/site.ts)).
5. **Rebuild**: Run `npm run build` so `generateStaticParams` and `sitemap.xml` pick up the new asset page automatically.

---

## Brand & SEO Configuration

All branding constants live in [`lib/site.ts`](lib/site.ts) and [`lib/env.ts`](lib/env.ts):

- `SITE_NAME` (`ICONOVA`) — updates navbar, footer, page titles, metadata, JSON-LD, manifest, and attribution snippets
- `SITE_TITLE`, `SITE_DESCRIPTION`, `SITE_KEYWORDS` — drives SEO metadata, OpenGraph, and Twitter cards
- `SITE_URL` — canonical domain (configurable via `NEXT_PUBLIC_SITE_URL`)
- `CONTACT_EMAIL`, `FIGMA_FILE_URL`

---

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Useful scripts:

- `npm run lint` — run ESLint (`eslint-config-next` + `eslint-config-prettier`)
- `npm test` — run Vitest test suite
- `npm run build` — production build and static route generation
- `npx prettier --check .` — verify code formatting

---

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Set environment variables:
   ```text
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   NEXT_PUBLIC_SITE_NAME=ICONOVA
   ASSET_BACKEND=local
   ```
4. Deploy — Vercel runs `npm run build` and serves all pages, `manifest.webmanifest`, `sitemap.xml`, and `robots.txt`.
