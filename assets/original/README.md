# ICONOVA Original Assets Dropzone

Place your own AI-generated or custom 3D icon files here to include them automatically in the dedicated **`original`** set when running `npm run ingest` (or `npx tsx scripts/ingest.ts`).

Supported layouts:
- `assets/original/<slug>.png` (and optional matching `<slug>.glb`)
- Optionally include `assets/original/<slug>.json` for custom `name`, `category`, `tags`, `description`, and `featured`.

All icons ingested from this folder (and the existing 12 core studio assets in `public/downloads/*.png`) are tagged with:
- `set`: `"original"`
- `license`: `"ICONOVA Original License (Attribution Required)"`
- `sourceRepo`: `"iconova/original"`

They are kept strictly separate from third-party open-source sets (`3dicons`, `iconsouk-soft-3d`).
