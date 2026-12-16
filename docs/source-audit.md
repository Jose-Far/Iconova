# Source Repository License & Content Audit (Phase 0)

> **Status:** APPROVED — User reviewed Phase 0 and locked final scope below. Only approved sets (`original`, `realvjy/3dicons` clay+color, `Novissium/iconsouk-soft-3d` `cobalt` default + all 8 SVG palettes) are ingested. All other 9 candidate repositories remain excluded.

---

## Audit Rules Applied

1. Any repository with a **missing**, **ambiguous**, **external-only**, **non-commercial**, or **anti-redistribution / anti-standalone-distribution** license is marked **`ASK ME`** (or **`EXCLUDE`** where explicitly prohibited as a code/widget pack) and will **not** be ingested without explicit written confirmation.
2. Repositories that are **code libraries or generators** (not pre-built icon asset packs) are **not** ingested as icons; alternative integration options are noted below.
3. All counts and license clauses below were verified directly from disk under `/vendor/*`.

---

## Audit Summary Table

| Repo | Type | License (Name + File Path) | Commercial Use Allowed | Redistribution of Files Allowed | Attribution Required (and Exact Wording) | File Formats Found | Icon Count | Style | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [`realvjy/3dicons`](https://github.com/realvjy/3dicons) | Icon pack manifest + Gatsby website (CDN-hosted PNGs) | **CC0 1.0 Universal** (`vendor/3dicons/LICENSE`); Gatsby code `0BSD` (`vendor/3dicons/package.json`) | Yes | Yes | **No** (public domain dedication; courtesy credit optional: `3dicons by Vijay Verma`) | `.md` metadata referencing remote `.png` (4 variants/icon); site `.png`/`.svg`/`.jpg`/`.gif`/`.mp4` in `static/` | **120** unique icons (**240** selected: `clay` + `color`; 480 total w/ gradient+premium) | `clay`, `color` | **INCLUDE** *(`clay` + `color` only = 240 icons, self-hosted; `gradient`/`premium` excluded by config flag)* |
| [`Novissium/iconsouk-soft-3d`](https://github.com/Novissium/iconsouk-soft-3d) | Icon pack | **Creative Commons Attribution 4.0 (CC BY 4.0)** (`vendor/iconsouk-soft-3d/LICENSE`) | Yes | Yes *(must retain attribution & mark changes)* | **Yes** — `README.md` line 48: `"Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com)"` + CC BY 4.0 link & resize/convert note | `.svg` (20,400 vector files in `svg/<palette>/<category>/`), 1 `.png` preview | **2,550** unique icons (**1** default rasterized palette `cobalt`; **8** SVG palettes self-hosted = 20,400 SVGs) | `soft` | **INCLUDE** *(`cobalt` WebP/PNG + all 8 palette SVGs + browser canvas PNG)* |
| [`gbmillz/jolloficons`](https://github.com/gbmillz/jolloficons) | Icon pack (+ Vue showcase app) | **Missing** — `README.md` line 38 cites MIT (`LICENSE.md`), but **`LICENSE.md` does not exist** and `package.json` has no `license` field | Ambiguous / Unverified | Ambiguous / Unverified | Ambiguous (`README.md` names author `Gbolahan Fawale`, no license file) | `.svg` (144), `.png` (145), `.zip` (`public/icons/iconpack.zip`) | **160** unique icon stems across `public/icons/` (143 `.svg` + 1 `.png`) and `src/assets/img/` (142 files) | Mixed (`3D`, `abstract`, `emoji`, `isometric`) | **EXCLUDE** *(missing `LICENSE.md`)* |
| [`icons8/3d-kit`](https://github.com/icons8/3d-kit) | Icon pack | **External / Non-standard** — no `LICENSE` file; `package.json` states `"SEE LICENSE IN README.md"` which links externally to `https://icons8.com/license` | Conditional (link-back or paid plan per `icons8.com/license`) | Ambiguous / Likely Restricted (Icons8 free license prohibits asset-library redistribution without written consent) | **Yes** — `README.md` line 25: `"Just link back to Icons8 (https://icons8.com/license) when you use these."` | `.png` (1200×1200 transparent PNGs in `png/`) | **33** icons | `soft` / clean 3D | **EXCLUDE** *(no local `LICENSE`; external Icons8 terms)* |
| [`calvinsnax/soft-3d-icons`](https://github.com/calvinsnax/soft-3d-icons) | Icon pack + AI prompt harness | **Missing** — no `LICENSE` file; no license notice in `README.md` or `manifest.json` | Unspecified (All Rights Reserved by default) | Unspecified | Unspecified | `.png` (15 in `icons/`, 1 in `references/bad/`) | **15** icons | `soft` | **EXCLUDE** *(missing `LICENSE`)* |
| [`BIAsia/voxel-icon`](https://github.com/BIAsia/voxel-icon) | Icon pack + Codex generation skill | **Custom Non-Redistribution License** for `icons/` + **MIT** for `skill/` & `docs/` (`vendor/voxel-icon/LICENSE.md`) | Yes for end-user apps; **No** for icon packs/libraries | **No** — `LICENSE.md` line 37: *"You may not resell, redistribute, or republish the icon files themselves — original or modified — on their own or as part of another icon pack, asset library, template, or generator."* | No (for allowed end-user projects; catalog redistribution forbidden) | `.png` (30 icons in `icons/directed/` & `icons/native/` on opaque `#F4F4F4` background), `.gif`, `.py`/`.md` | **30** PNGs (15 subjects × 2 styles) | `voxel` | **EXCLUDE** *(`LICENSE.md` explicitly forbids asset-library redistribution)* |
| [`wangyz1999/3d-emoji-assets-generator`](https://github.com/wangyz1999/3d-emoji-assets-generator) | Generator (+ 2D Twemoji SVG inputs) | **Dual License**: Code = **MIT** (`LICENSE`), Graphics = **CC BY 4.0** (`LICENSE-GRAPHICS`) | Yes | Yes *(with CC BY 4.0 Twemoji attribution)* | **Yes** — `README.md` line 138: *"The emoji graphics used in generated assets are from Twemoji (https://github.com/jdecked/twemoji) by Twitter/X Corp. If you distribute or publish generated assets, you must include attribution to Twemoji"* | `.svg` (4,009 2D Twemoji inputs in `data/svg/`), `.ts`/`.tsx` generator app/CLI, 8 app `.png`s (0 pre-generated 3D `.glb`/`.png` files in repo) | **0** pre-rendered 3D assets *(4,009 2D source SVGs + CLI for 4,009 `.glb` emojis)* | `emoji` (`bubble`, `coin`, `flat`) | **EXCLUDE** *(Generator — noted as future interactive feature in `README.md`)* |
| [`oneocean-agency/oneocean-elements-free`](https://github.com/oneocean-agency/oneocean-elements-free) | Component library (HTML5 Canvas / JS widgets) | **Custom Free Elements License** (`vendor/oneocean-elements-free/LICENSE.md`) | Yes for end projects/client work; **No** as component/asset pack | **No** — `LICENSE.md` lines 15–16: forbid *"Resell or redistribute these files, modified or not, as a library, template, kit, theme, component pack or asset — free or paid. Use them to build a product whose main value is the elements themselves."* | No (for permitted end-product use) | `.js` (12), `.css` (12), `.html` (13), `.gif` (12 previews) | **2** interactive 3D-shaded icon widgets (`#64 cloud-upload`, `#68 star-rating`) out of 12 elements | `soft` / shaded 3D canvas | **EXCLUDE** *(Component library + forbids redistribution as pack/asset)* |
| [`beebls/react-3d-icons`](https://github.com/beebls/react-3d-icons) | Component library (React Three Fiber SVG extruder) | **MIT** (`vendor/react-3d-icons/LICENSE`); bundled brand SVGs in `src/icons/` are from Simple Icons (CC0 + third-party trademarks) | Yes (MIT code; brand logos subject to trademark rules) | Yes (MIT code; preserve notice; trademark constraints apply to brand SVGs) | MIT copyright notice (`Copyright (c) 2022 beebls`) for library code | `.svg` (2,243 flat 2D brand logos in `src/icons/`), `.js`/`.jsx` (R3F extrusion code) | **0** pre-rendered 3D assets *(extrudes 2,243 2D brand SVGs at runtime)* | Extruded 3D SVG | **EXCLUDE** *(Component library — noted as future interactive feature in `README.md`)* |
| [`joangeldelarosa/pxlkit`](https://github.com/joangeldelarosa/pxlkit) | Component library + code-encoded pixel icon packs | **Split License** (`LICENSE`): Code = **MIT** (`LICENSE-CODE`), Assets = **Pxlkit Asset License** (`LICENSE-ASSETS`), plus `TRADEMARK_POLICY` | Yes for shipped apps with attribution; **No** as standalone asset library | **No** — `LICENSE-ASSETS` lines 34–36 forbid *"redistributing the assets or substantial portions of them as a standalone icon pack, design kit, stock asset bundle, template, or competing library"* | Yes for shipped apps (`"Icons by Pxlkit"` / `"Powered by Pxlkit"` linking to `https://pxlkit.xyz`) | `.ts`/`.tsx`/`.vue` (166 icon definition `.ts` files with 16×16 character grids), `.png` (app/test images only) | **226+** icons (231 exported symbols across 7 TS packs) | `pixel` (+ R3F `voxel` world preview) | **EXCLUDE** *(`LICENSE-ASSETS` forbids standalone icon library / downloadable file redistribution)* |
| [`iplustsolution/otttter-icon`](https://github.com/iplustsolution/otttter-icon) | Generator / Code library (Rust crate) | **Multi-license** (`Cargo.toml`): Own code & otters = **MIT OR Apache-2.0** (`LICENSE-MIT`, `LICENSE-APACHE`); Lucide = **ISC & MIT** (`LICENSE-LUCIDE`); Social brands = **CC0 1.0 Simple Icons** (`LICENSE-SIMPLE-ICONS`) | Yes *(trademarks apply to brand logos)* | Yes *(preserve MIT/Apache-2.0/ISC notices; follow brand trademark rules)* | Retain MIT / Apache-2.0 / ISC (Lucide & Feather) license notices in distributions | `.rs` (2,293 Rust modules generating SVG strings programmatically; **0** `.svg`/`.png`/`.glb` files stored) | **2,293** programmatic Rust icon functions (`otter`: 30, `brand`: 73, rest Lucide-based) | Glossy 3D SVG & 2D SVG | **EXCLUDE** *(Code library / Rust generator — noted as future interactive feature in `README.md`)* |
| **`ICONOVA Original`** *(First-party set)* | First-party AI-generated 3D icon pack | **ICONOVA Original License (Attribution Required)** (`/license`) | Yes *(with visible attribution)* | **No** standalone resale/pack redistribution; end-product use permitted | **Yes** — `<a href="https://iconova.com">Icons by ICONOVA</a>` | `.png` (2000×2000), `.webp` (500×500), `.glb` | **12** (+ placeholder folder `assets/original/` for future AI-generated additions) | `clay` | **INCLUDE** *(kept strictly separate from third-party sets)* |

---

## Detailed Findings & Integration Notes

### 1. Approved / Clean-License Candidates (`INCLUDE`)

#### `realvjy/3dicons`
- **Important Technical Finding:** The GitHub repo itself (`vendor/3dicons`) is the Gatsby showcase site (`120` markdown manifests in `vendor/3dicons/content/3dicons-meta/*.md`, plus hero/UI media in `static/`). Each markdown file specifies 4 high-resolution PNG URLs hosted on DigitalOcean Spaces CDN (`clay`, `gradient`, `color`, `premium`) totaling **480 CDN PNG assets**.
- **License:** `CC0 1.0 Universal` (`vendor/3dicons/LICENSE`) puts all 3D icon artwork into the public domain — commercial use, modification, mirroring, PNG/WebP conversion, and bundling in ICONOVA ZIP packs are unconditionally allowed without legal attribution (though giving optional courtesy credit to `3dicons / Vijay Verma` with a link to `https://3dicons.co` is great practice).
- **Phase 1 Plan (if approved):** Update/write `/scripts/ingest.ts` to download & cache the CC0 PNGs referenced in `content/3dicons-meta/*.md` into `/vendor/3dicons-cache/` (or fetch cleanly) and generate 500×500 WebP previews + 1000px PNG downloads. Confirm whether you want **all 4 finishes** (480 assets) or specifically the **clay** / **color** variants (120–240 assets).

#### `Novissium/iconsouk-soft-3d`
- **Structure:** Contains **20,400 SVG files** organized cleanly as `svg/<palette>/<category>/<icon>.svg` across **8 palettes** (`cobalt`, `cyan`, `gold`, `holo`, `pink`, `rosegold`, `silver`, `violet`), each containing **2,550 icons** across 33 categories (e.g., `interface`, `people`, `office`, `buildings`, `travel`, `dev`, `food`, `house`, `animals`, `weather`, etc.). Every SVG uses multi-stop `<linearGradient>` shading on a `24×24` viewBox.
- **License:** `CC BY 4.0` (`vendor/iconsouk-soft-3d/LICENSE`) permits commercial use, rasterization to PNG/WebP via `sharp`, and ZIP redistribution **with mandatory attribution**:
  - Required credit text (`README.md` line 48): `Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com)`
- **Phase 1 Sizing Decision Needed:** Generating both a 500×500 WebP preview and a 1000px PNG for all **20,400** SVGs would produce ~40,800 raster images (potentially several GBs, exceeding Vercel/Git limits and requiring Cloudflare R2 in Phase 4). Please confirm whether to:
  - **(Recommended)** Ingest **2,550 canonical icons** from one primary palette (e.g., `holo` or `cobalt`, preserving SVG source + palette variants or importing SVG color variants lazily), **or**
  - Ingest all **8 color palettes (20,400 icons)** and configure Cloudflare R2 storage in Phase 4.

---

### 2. Blocked Pending User Review (`ASK ME` — Not Ingested)

1. **`gbmillz/jolloficons`**
   - `README.md` says *"licensed under the MIT License - see the LICENSE.md file for details"*, **but `LICENSE.md` is missing from the repository** and `package.json` omits `license`.
   - Also contains inconsistent/mixed files (`public/icons/iconpack.zip`, some 2D SVGs, mixed raster/vector filenames like `cake (.svg` and duplicate spellings `etheruem.svg`/`ethereum.svg`).
   - **Recommendation:** Do **not** ingest unless you manually obtain confirmation or `LICENSE.md` from the author (`Gbolahan Fawale`).

2. **`icons8/3d-kit`**
   - Contains **33** high-quality 1200×1200 transparent PNGs in `vendor/3d-kit/png/`, **but has no `LICENSE` file in the repo**. `README.md` and `package.json` delegate licensing to `https://icons8.com/license` (*"Just link back to Icons8 (https://icons8.com/license) when you use these"*).
   - Icons8's standard license restricts redistributing raw Icons8 files in another downloadable icon catalog/platform without explicit partnership/permission.
   - **Recommendation:** **Exclude** unless you confirm direct redistribution rights under Icons8's terms.

3. **`calvinsnax/soft-3d-icons`**
   - Contains **15** soft 3D PNGs (`vendor/soft-3d-icons/icons/*.png`), **but has zero license file (`LICENSE`) and no license terms in `README.md` or `manifest.json`**.
   - Without a license, copyright defaults to All Rights Reserved.
   - **Recommendation:** **Exclude** unless you contact the author to add an MIT/CC0/CC-BY license.

4. **`BIAsia/voxel-icon`**
   - Contains **30** voxel PNGs (`15` in `icons/directed/`, `15` in `icons/native/`) rendered on an opaque `#F4F4F4` background (not transparent).
   - `vendor/voxel-icon/LICENSE.md` line 37 explicitly states: *"You may not resell, redistribute, or republish the icon files themselves — original or modified — on their own or as part of another icon pack, asset library, template, or generator."*
   - **Recommendation:** **Exclude `icons/`** (hard legal blocker). *(The `skill/voxel-icon/` generation guide/scripts are MIT-licensed if ever useful for internal tooling, though not needed for ICONOVA.)*

5. **`joangeldelarosa/pxlkit`** *(Split License — Assets Blocked)*
   - Code packages (`packages/core`, `ui-kit`, `voxel`) are **MIT** (`LICENSE-CODE`), while the 7 icon packs (`gamification`, `feedback`, `social`, `weather`, `ui`, `effects`, `parallax`; 226+ grid-encoded pixel icons) are governed by **`LICENSE-ASSETS`**, which explicitly forbids *"redistributing the assets or substantial portions of them as a standalone icon pack, design kit, stock asset bundle, template, or competing library"* or *"reselling the assets as downloadable files whose primary value is the assets themselves"*.
   - **Recommendation:** **Exclude** the icon packs from ICONOVA's downloadable catalog. If desired later, its MIT-licensed UI/Three.js voxel utilities could be referenced separately.

---

### 3. Code Libraries & Generators (`EXCLUDE` as Asset Packs — Alternative Uses)

1. **`wangyz1999/3d-emoji-assets-generator`** *(Generator)*
   - **What it is:** A Next.js + Three.js (`ExtrudeGeometry`) web app and CLI that converts 4,009 **2D Twemoji SVGs** (`vendor/3d-emoji-assets-generator/data/svg/`) into 3D `.glb`/`.obj`/`.stl`/`.usdz` models in `bubble`, `coin`, and `flat` presets. No pre-rendered 3D assets exist in the git repo itself (the README links to external Google Drive ZIPs).
   - **License:** MIT code + CC BY 4.0 graphics (requires attribution to **Twemoji by Twitter/X Corp**).
   - **How ICONOVA could use it instead:**
     - Add an interactive **"3D Emoji Extruder" studio tool** inside ICONOVA powered by its MIT Three.js `ExtrudeGeometry` pipeline, **or**
     - Explicitly ask to run its CC BY 4.0 pipeline offline to generate a curated set of `3d-emoji` `.glb`/`.png` packs with Twemoji attribution.

2. **`beebls/react-3d-icons`** *(Component Library)*
   - **What it is:** A React Three Fiber wrapper component (`<Icon file={...} depth={...} />`) that dynamically extrudes flat 2D SVGs into interactive 3D meshes in the browser, bundled with 2,243 2D brand SVGs from Simple Icons.
   - **License:** MIT code (`Copyright (c) 2022 beebls`); brand SVGs carry third-party trademark guidelines (usable only to refer to the brand).
   - **How ICONOVA could use it instead:**
     - Adapt its lightweight R3F `SVGLoader` + `ExtrudeGeometry` technique to add an **"Instant 3D Extrude" toggle** to ICONOVA's existing 2D SVG icons (e.g., `/icons-2d/[slug]`) so users can preview and export 2D icons in 3D without ingesting third-party brand logos.

3. **`iplustsolution/otttter-icon`** *(Code Library / Generator)*
   - **What it is:** A Rust crate (`2,293` `.rs` icon modules in `src/`) that compiles SVG strings programmatically (mixing Lucide icons, 73 Simple Icons brand logos, and 30 original `otter` mascot icons) wrapped with glossy 3D SVG filter/gradient effects. Contains zero `.svg`, `.png`, or `.glb` asset files.
   - **License:** `MIT OR Apache-2.0` (own code & otter icons), `ISC & MIT` (Lucide/Feather), `CC0 1.0` + trademark notice (Simple Icons).
   - **How ICONOVA could use it instead:**
     - Port its glossy 3D SVG filter/gradient technique into ICONOVA's preview controls for 2D SVGs, **or** optionally compile & extract only its **30 original MIT/Apache-2.0 `otter` icons** if you want mascot SVGs.

4. **`oneocean-agency/oneocean-elements-free`** *(Component Library — Prohibited Redistribution)*
   - **What it is:** 12 standalone HTML5 Canvas / JS interactive snippets (mostly animated backgrounds, magnetic cards, and text effects; only `#64 cloud-upload` and `#68 star-rating` are 3D-shaded widgets).
   - **License:** Strictly forbids redistributing as a component pack, template, kit, or asset, or building a product whose main value is the elements themselves.
   - **How ICONOVA could use it:** **Exclude completely** (do not ingest or redistribute).

---

## Final Phase 0 Sign-Off & Decisions

User approved Phase 0 with the following binding scope:
1. **`realvjy/3dicons` (`INCLUDE`):** Ingest `clay` and `color` finishes only (**240** icons). Download and self-host PNGs under `/public` (no CDN hotlinking), keeping `gradient`/`premium` excluded via configurable `--3dicons-finishes=clay,color` flag in `/scripts/ingest.ts`.
2. **`Novissium/iconsouk-soft-3d` (`INCLUDE`):** Ingest all **2,550** icons with **`cobalt`** as the sole pre-rasterized default palette (500px WebP + 1000px PNG). Copy/self-host SVGs for **all 8 palettes** under `/public` for live palette switching, SVG downloads, and on-demand browser Canvas PNG export. Require exact CC BY 4.0 attribution (`"Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com)"`), CC BY 4.0 URL, and resize/conversion disclosure.
3. **Excluded Third-Party Asset Packs (`jolloficons`, `icons8/3d-kit`, `soft-3d-icons`, `voxel-icon`, `pxlkit`, `oneocean-elements-free`):**
   - `jolloficons`: Missing `LICENSE.md` file despite README claiming MIT; ambiguous license state.
   - `icons8/3d-kit`: Missing repository `LICENSE` file; delegates to external `icons8.com/license` restricting asset-library redistribution.
   - `calvinsnax/soft-3d-icons`: Missing `LICENSE` file and no license grant in `README.md`.
   - `BIAsia/voxel-icon`: Explicit non-redistribution clause in `LICENSE.md` prohibiting repackaging in another icon pack/asset library.
   - `joangeldelarosa/pxlkit`: Split `LICENSE-ASSETS` prohibits standalone icon pack or downloadable asset redistribution.
   - `oneocean-agency/oneocean-elements-free`: Free Elements License forbids redistributing files as a component pack/asset library.
4. **Excluded Code Libraries / Generators (`3d-emoji-assets-generator`, `react-3d-icons`, `otttter-icon`):** Kept out of Phase 1 asset ingestion and documented in `README.md` as candidate future interactive features.
5. **First-Party `ICONOVA Original` Set:** Preserved and managed as a dedicated `original` set with its own license (`ICONOVA Original License (Attribution Required)`), strictly separated from third-party packs.
