# ClayDrop — Free 3D Clay Icon Library

A static, SEO-friendly 3D clay icon library built with **Next.js (App Router)**, **TypeScript (strict mode)**, **Tailwind CSS**, **Fuse.js**, and **JSZip + file-saver**.

Every icon is free for personal and commercial use **with attribution**, and every download surface provides one-click HTML and plain-text credit snippets.

---

## Placeholder Assets Note

The repository currently includes 12 generated 3D clay placeholder icons (`rocket`, `shield`, `lightbulb`, `wallet`, `chat-bubble`, `cloud`, `lock`, `chart`, `camera`, `heart`, `bell`, `gear`) across 4 categories (`startup`, `security`, `communication`, `finance`).

To swap in your real renders:
- Replace the 500×500 WebP previews in `/public/previews/*.webp`
- Replace the 2000×2000 transparent PNGs in `/public/downloads/*.png`
- Optional pre-built ZIP archives can be placed in `/public/packs/`, though client-side **Download all (ZIP)** already bundles PNGs + `ATTRIBUTION-AND-LICENSE.txt` automatically.

---

## How to Add New Icons

1. **Create the preview WebP**: Export a `500×500` `.webp` preview and drop it into:
   ```text
   public/previews/<slug>.webp
   ```
2. **Create the full-resolution PNG**: Export a `2000×2000` transparent `.png` and drop it into:
   ```text
   public/downloads/<slug>.png
   ```
3. **Add an entry to `/data/icons.json`**:
   ```json
   {
     "slug": "trophy",
     "name": "Trophy",
     "category": "startup",
     "tags": ["award", "winner", "milestone", "growth"],
     "description": "Soft 3D clay trophy for milestones, leaderboards, and achievements.",
     "preview": "/previews/trophy.webp",
     "png": "/downloads/trophy.png",
     "figmaUrl": "https://www.figma.com/community",
     "createdAt": "2026-12-12",
     "featured": true
   }
   ```
   Supported categories out of the box: `startup`, `security`, `communication`, `finance` (or add new categories in `/lib/site.ts`).
4. **Rebuild**: Run `npm run build` so `generateStaticParams` and `sitemap.xml` pick up the new icon page automatically.

---

## How to Rename the Site

All branding constants live in one file: [`lib/site.ts`](lib/site.ts).

Update:
- `SITE_NAME` — updates navbar, footer, page titles, metadata, JSON-LD, and attribution snippets
- `SITE_URL` — canonical domain (also configurable via `NEXT_PUBLIC_SITE_URL`)
- `SITE_DESCRIPTION`, `CONTACT_EMAIL`, `FIGMA_FILE_URL`

---

## Local Development

```bash
npm install
npm run dev
```

Useful scripts:
- `npm run lint` — run ESLint (`eslint-config-next` + `eslint-config-prettier`)
- `npm run build` — production build and static route generation
- `npx prettier --check .` — verify code formatting

---

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Set the environment variable:
   ```text
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   ```
4. Click **Deploy** — Vercel automatically runs `npm run build` and serves all static pages, `sitemap.xml`, and `robots.txt`.
