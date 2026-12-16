import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fork } from "node:child_process";
import sharp from "sharp";
import {
  allocateUniqueSlug,
  buildTags,
  extractDominantPaletteFromRgba,
  normalizeCategorySlug,
  toSlug,
  toTitleName,
} from "../lib/slug";

export interface UnifiedIconRecord {
  slug: string;
  name: string;
  set: string;
  style: string;
  category: string;
  tags: string[];
  dominantColor: string;
  palette: string[];
  preview: string;
  png: string;
  svg?: string;
  glb?: string;
  width: number;
  height: number;
  license: string;
  licenseUrl: string;
  author?: string;
  sourceRepo: string;
  sourceUrl: string;
  attributionText: string;
  attributionHtml: string;
  attributionRequired: boolean;
  modifiedNote?: string;
  createdAt: string;
  featured: boolean;
  // Backward-compatible & palette-switcher fields
  description: string;
  figmaUrl?: string;
  modelUrl?: string;
  modelFormat?: "glb" | "gltf" | "obj" | "stl" | "fbx" | "usdz";
  modelSizeBytes?: number;
  defaultPalette?: string;
  availablePalettes?: string[];
  svgPalettes?: Record<string, string>;
}

export interface SourceSetRecord {
  id: string;
  name: string;
  author: string;
  license: string;
  licenseUrl: string;
  repo: string;
  sourceUrl: string;
  attributionRequired: boolean;
  attributionText: string;
  attributionHtml: string;
  repackAllowed: boolean;
  style: string;
  count: number;
  defaultPalette?: string;
  palettes?: string[];
  description: string;
  modifiedNote?: string;
}

interface OverrideIconPatch {
  name?: string;
  category?: string;
  tags?: string[];
  description?: string;
  featured?: boolean;
  createdAt?: string;
  style?: string;
}

interface OverridesFile {
  _comment?: string;
  icons: Record<string, OverrideIconPatch>;
}

interface IngestCliConfig {
  finishes3dIcons: string[];
  iconsoukDefaultPalette: string;
  onlySets: Set<string> | null;
  force: boolean;
  skipNetwork: boolean;
  workers: number;
  isWorker: boolean;
  workerTaskFile?: string;
}

interface RasterWorkItem {
  kind: "svg" | "png";
  inputPath: string;
  previewOutPath: string;
  pngOutPath: string;
  metaCachePath: string;
  targetPngSize: number;
}

const ROOT = process.cwd();
const VENDOR_DIR = path.join(ROOT, "vendor");
const CACHE_DIR = path.join(VENDOR_DIR, ".cache");
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const OVERRIDES_PATH = path.join(DATA_DIR, "overrides.json");
const ICONS_JSON_PATH = path.join(DATA_DIR, "icons.json");
const SOURCES_JSON_PATH = path.join(DATA_DIR, "sources.json");
const PUBLIC_SEARCH_INDEX_PATH = path.join(PUBLIC_DIR, "icons-search-index.json");

const SITE_URL = (
  process.env.SITE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

const ICONSOUK_PALETTES = [
  "cobalt",
  "cyan",
  "gold",
  "holo",
  "pink",
  "rosegold",
  "silver",
  "violet",
] as const;

const VALID_3DICONS_FINISHES = new Set(["clay", "color", "gradient", "premium"]);

function parseCliArgs(argv: string[]): IngestCliConfig {
  let finishes3dIcons = ["clay", "color"];
  let iconsoukDefaultPalette = "cobalt";
  let onlySets: Set<string> | null = null;
  let force = false;
  let skipNetwork = false;
  let workers = Math.max(2, Math.min(10, os.cpus().length - 1));
  let isWorker = false;
  let workerTaskFile: string | undefined;

  for (const arg of argv) {
    if (arg.startsWith("--3dicons-finishes=")) {
      const vals = arg
        .slice("--3dicons-finishes=".length)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s) => VALID_3DICONS_FINISHES.has(s));
      if (vals.length === 0) {
        throw new Error(
          `Invalid --3dicons-finishes. Allowed values: ${Array.from(VALID_3DICONS_FINISHES).join(", ")}`,
        );
      }
      finishes3dIcons = vals;
    } else if (arg.startsWith("--iconsouk-default-palette=")) {
      const val = arg.slice("--iconsouk-default-palette=".length).trim().toLowerCase();
      if (!ICONSOUK_PALETTES.includes(val as (typeof ICONSOUK_PALETTES)[number])) {
        throw new Error(
          `Invalid --iconsouk-default-palette "${val}". Allowed: ${ICONSOUK_PALETTES.join(", ")}`,
        );
      }
      iconsoukDefaultPalette = val;
    } else if (arg.startsWith("--set=")) {
      const vals = arg
        .slice("--set=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      onlySets = new Set(vals);
    } else if (arg === "--force") {
      force = true;
    } else if (arg === "--skip-network") {
      skipNetwork = true;
    } else if (arg.startsWith("--workers=")) {
      const n = Number(arg.slice("--workers=".length));
      if (Number.isFinite(n) && n >= 1) workers = Math.min(16, Math.round(n));
    } else if (arg === "--worker") {
      isWorker = true;
    } else if (arg.startsWith("--task-file=")) {
      workerTaskFile = arg.slice("--task-file=".length);
    }
  }

  return {
    finishes3dIcons,
    iconsoukDefaultPalette,
    onlySets,
    force,
    skipNetwork,
    workers,
    isWorker,
    workerTaskFile,
  };
}

function assertFileExists(filePath: string, reason: string) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`[LICENSE / SOURCE FAILURE] Missing required file "${filePath}": ${reason}`);
  }
}

function assertLicenseNotice(filePath: string, requiredPattern: RegExp, setName: string) {
  assertFileExists(filePath, `Missing license file for approved set "${setName}"`);
  const content = fs.readFileSync(filePath, "utf8");
  if (!requiredPattern.test(content)) {
    throw new Error(
      `[LICENSE VALIDATION FAILURE] License file "${filePath}" for "${setName}" did not match expected license pattern.`,
    );
  }
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function readOverrides(): OverridesFile {
  if (!fs.existsSync(OVERRIDES_PATH)) {
    return { icons: {} };
  }
  const raw = fs.readFileSync(OVERRIDES_PATH, "utf8");
  const parsed = JSON.parse(raw) as OverridesFile;
  return {
    _comment: parsed._comment,
    icons: parsed.icons ?? {},
  };
}

function applyOverrides(
  record: UnifiedIconRecord,
  overrides: OverridesFile,
): UnifiedIconRecord {
  const patch = overrides.icons[record.slug];
  if (!patch) return record;
  return {
    ...record,
    name: patch.name ?? record.name,
    category: patch.category ?? record.category,
    tags: patch.tags ?? record.tags,
    description: patch.description ?? record.description,
    featured: patch.featured ?? record.featured,
    createdAt: patch.createdAt ?? record.createdAt,
    style: patch.style ?? record.style,
  };
}

async function processSingleRasterTask(item: RasterWorkItem, force: boolean) {
  const hasOutputs =
    fs.existsSync(item.previewOutPath) &&
    fs.existsSync(item.pngOutPath) &&
    fs.existsSync(item.metaCachePath);

  if (hasOutputs && !force) {
    return;
  }

  ensureDir(path.dirname(item.previewOutPath));
  ensureDir(path.dirname(item.pngOutPath));
  ensureDir(path.dirname(item.metaCachePath));

  const inputBuf = fs.readFileSync(item.inputPath);

  if (item.kind === "svg") {
    // Rasterize vector SVG once at 1000x1000 resolution and fan out to PNG, 500px WebP, and 32px color swatch buffer.
    const density = Math.round((item.targetPngSize / 24) * 72);
    const { data, info } = await sharp(inputBuf, { density })
      .resize(item.targetPngSize, item.targetPngSize, {
        fit: "contain",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const [pngBuf, webpBuf, rawSmall] = await Promise.all([
      sharp(data, { raw: info }).png({ compressionLevel: 6 }).toBuffer(),
      sharp(data, { raw: info })
        .resize(500, 500, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 86 })
        .toBuffer(),
      sharp(data, { raw: info })
        .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .raw()
        .toBuffer(),
    ]);

    fs.writeFileSync(item.pngOutPath, pngBuf);
    fs.writeFileSync(item.previewOutPath, webpBuf);
    const paletteInfo = extractDominantPaletteFromRgba(rawSmall);
    fs.writeFileSync(
      item.metaCachePath,
      JSON.stringify({
        width: info.width,
        height: info.height,
        ...paletteInfo,
      }),
    );
    return;
  }

  // PNG source: never upscale above source dimensions
  const meta = await sharp(inputBuf).metadata();
  const srcW = meta.width ?? item.targetPngSize;
  const srcH = meta.height ?? item.targetPngSize;
  const targetPngW = Math.min(item.targetPngSize, srcW);
  const targetPngH = Math.min(item.targetPngSize, srcH);
  const previewW = Math.min(500, srcW);
  const previewH = Math.min(500, srcH);

  const [pngBuf, webpBuf, rawSmall] = await Promise.all([
    sharp(inputBuf)
      .resize(targetPngW, targetPngH, {
        fit: "contain",
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .ensureAlpha()
      .png({ compressionLevel: 6 })
      .toBuffer(),
    sharp(inputBuf)
      .resize(previewW, previewH, {
        fit: "contain",
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .ensureAlpha()
      .webp({ quality: 86 })
      .toBuffer(),
    sharp(inputBuf)
      .resize(32, 32, {
        fit: "contain",
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .ensureAlpha()
      .raw()
      .toBuffer(),
  ]);

  fs.writeFileSync(item.pngOutPath, pngBuf);
  fs.writeFileSync(item.previewOutPath, webpBuf);
  const paletteInfo = extractDominantPaletteFromRgba(rawSmall);
  fs.writeFileSync(
    item.metaCachePath,
    JSON.stringify({
      width: targetPngW,
      height: targetPngH,
      ...paletteInfo,
    }),
  );
}

async function runRasterTasksParallel(
  tasks: RasterWorkItem[],
  workers: number,
  force: boolean,
): Promise<void> {
  const pending = tasks.filter(
    (t) =>
      force ||
      !fs.existsSync(t.previewOutPath) ||
      !fs.existsSync(t.pngOutPath) ||
      !fs.existsSync(t.metaCachePath),
  );

  if (pending.length === 0) {
    console.log("  [cache] All previews, PNGs, and color palettes already up to date.");
    return;
  }

  console.log(
    `  [raster] Processing ${pending.length} icons across ${workers} worker processes...`,
  );

  const tempTaskDir = path.join(CACHE_DIR, "worker-tasks");
  ensureDir(tempTaskDir);

  const workerCount = Math.min(workers, pending.length);
  const chunks: RasterWorkItem[][] = Array.from({ length: workerCount }, () => []);
  pending.forEach((task, idx) => {
    chunks[idx % workerCount].push(task);
  });

  const tsxCli = path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");
  const scriptPath = path.join(ROOT, "scripts", "ingest.ts");

  let completed = 0;
  const startedAt = Date.now();

  await Promise.all(
    chunks.map((chunk, workerIdx) => {
      const taskFile = path.join(tempTaskDir, `batch-${workerIdx}.json`);
      fs.writeFileSync(taskFile, JSON.stringify({ force, items: chunk }));

      return new Promise<void>((resolve, reject) => {
        const child = fork(tsxCli, [scriptPath, "--worker", `--task-file=${taskFile}`], {
          cwd: ROOT,
          stdio: ["ignore", "pipe", "pipe", "ipc"],
        });

        child.stdout?.on("data", (buf: Buffer) => {
          const lines = buf.toString().trim().split("\n");
          for (const line of lines) {
            if (line.startsWith("DONE_ITEM")) {
              completed += 1;
              if (completed % 100 === 0 || completed === pending.length) {
                const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
                console.log(`  [raster] ${completed}/${pending.length} done (${elapsedSec}s)`);
              }
            }
          }
        });

        let stderr = "";
        child.stderr?.on("data", (buf: Buffer) => {
          stderr += buf.toString();
        });

        child.on("exit", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`Worker ${workerIdx} exited with code ${code}: ${stderr}`));
        });
      });
    }),
  );
}

async function runWorkerMode(taskFile: string) {
  sharp.concurrency(1);
  const payload = JSON.parse(fs.readFileSync(taskFile, "utf8")) as {
    force: boolean;
    items: RasterWorkItem[];
  };

  for (const item of payload.items) {
    await processSingleRasterTask(item, payload.force);
    process.stdout.write("DONE_ITEM\n");
  }
}

function readCachedMeta(metaCachePath: string): {
  width: number;
  height: number;
  dominantColor: string;
  palette: string[];
} {
  if (!fs.existsSync(metaCachePath)) {
    return { width: 1000, height: 1000, dominantColor: "#8B5CF6", palette: ["#8B5CF6"] };
  }
  return JSON.parse(fs.readFileSync(metaCachePath, "utf8"));
}

async function downloadWithRetry(url: string, destPath: string, retries = 3): Promise<void> {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
    return;
  }
  ensureDir(path.dirname(destPath));
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} fetching ${url}`);
      }
      const arr = await res.arrayBuffer();
      fs.writeFileSync(destPath, Buffer.from(arr));
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastErr;
}

function parseMarkdownFrontmatter(mdText: string): Record<string, string> {
  const match = mdText.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim();
    result[key] = val;
  }
  return result;
}

async function ingestOriginalSet(
  usedSlugs: Set<string>,
  overrides: OverridesFile,
): Promise<{ icons: UnifiedIconRecord[]; source: SourceSetRecord }> {
  console.log("\n[1/3] Processing ICONOVA Original set...");

  const downloadsDir = path.join(PUBLIC_DIR, "downloads");
  const previewsDir = path.join(PUBLIC_DIR, "previews");
  const modelsDir = path.join(PUBLIC_DIR, "models");
  const originalDropDir = path.join(ROOT, "assets", "original");
  const metaDir = path.join(CACHE_DIR, "meta", "original");
  ensureDir(metaDir);

  const entries: Array<{
    rawSlug: string;
    pngAbs: string;
    previewAbs: string;
    pngWeb: string;
    previewWeb: string;
    glbWeb?: string;
    glbSize?: number;
    extraJson?: Partial<UnifiedIconRecord>;
  }> = [];

  // Existing core Original PNGs in public/downloads/*.png
  if (fs.existsSync(downloadsDir)) {
    for (const file of fs.readdirSync(downloadsDir).sort()) {
      if (!file.endsWith(".png")) continue;
      const stem = path.basename(file, ".png");
      const pngAbs = path.join(downloadsDir, file);
      const previewAbs = path.join(previewsDir, `${stem}.webp`);
      const modelAbs = path.join(modelsDir, `${stem}.glb`);
      const hasGlb = fs.existsSync(modelAbs);

      entries.push({
        rawSlug: stem,
        pngAbs,
        previewAbs,
        pngWeb: `/downloads/${file}`,
        previewWeb: fs.existsSync(previewAbs) ? `/previews/${stem}.webp` : `/downloads/${file}`,
        glbWeb: hasGlb ? `/models/${stem}.glb` : undefined,
        glbSize: hasGlb ? fs.statSync(modelAbs).size : undefined,
      });
    }
  }

  // Additional AI-generated PNGs dropped in assets/original/
  if (fs.existsSync(originalDropDir)) {
    for (const file of fs.readdirSync(originalDropDir).sort()) {
      if (!file.endsWith(".png")) continue;
      const stem = toSlug(path.basename(file, ".png"));
      if (entries.some((e) => e.rawSlug === stem)) continue;

      const srcPng = path.join(originalDropDir, file);
      const destPng = path.join(downloadsDir, `${stem}.png`);
      const destWebp = path.join(previewsDir, `${stem}.webp`);
      ensureDir(downloadsDir);
      ensureDir(previewsDir);
      if (!fs.existsSync(destPng)) fs.copyFileSync(srcPng, destPng);
      if (!fs.existsSync(destWebp)) {
        await sharp(srcPng)
          .resize(500, 500, { fit: "contain", withoutEnlargement: true })
          .webp({ quality: 88 })
          .toFile(destWebp);
      }

      const srcGlb = path.join(originalDropDir, `${stem}.glb`);
      let glbWeb: string | undefined;
      let glbSize: number | undefined;
      if (fs.existsSync(srcGlb)) {
        ensureDir(modelsDir);
        const destGlb = path.join(modelsDir, `${stem}.glb`);
        if (!fs.existsSync(destGlb)) fs.copyFileSync(srcGlb, destGlb);
        glbWeb = `/models/${stem}.glb`;
        glbSize = fs.statSync(destGlb).size;
      }

      const sidecarJsonPath = path.join(originalDropDir, `${stem}.json`);
      const extraJson = fs.existsSync(sidecarJsonPath)
        ? (JSON.parse(fs.readFileSync(sidecarJsonPath, "utf8")) as Partial<UnifiedIconRecord>)
        : undefined;

      entries.push({
        rawSlug: stem,
        pngAbs: destPng,
        previewAbs: destWebp,
        pngWeb: `/downloads/${stem}.png`,
        previewWeb: `/previews/${stem}.webp`,
        glbWeb,
        glbSize,
        extraJson,
      });
    }
  }

  const icons: UnifiedIconRecord[] = [];
  const attributionHtml = `<a href="${SITE_URL}">Icons by ICONOVA</a>`;
  const attributionText = `Icons by ICONOVA - ${SITE_URL}`;

  for (const entry of entries) {
    const slug = allocateUniqueSlug(entry.rawSlug, "original", usedSlugs);
    const metaCache = path.join(metaDir, `${slug}.json`);
    if (!fs.existsSync(metaCache)) {
      const meta = await sharp(entry.pngAbs).metadata();
      const rawSmall = await sharp(entry.pngAbs)
        .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .ensureAlpha()
        .raw()
        .toBuffer();
      const colors = extractDominantPaletteFromRgba(rawSmall);
      fs.writeFileSync(
        metaCache,
        JSON.stringify({
          width: meta.width ?? 2000,
          height: meta.height ?? 2000,
          ...colors,
        }),
      );
    }

    const meta = readCachedMeta(metaCache);
    const baseRecord: UnifiedIconRecord = {
      slug,
      name: entry.extraJson?.name ?? toTitleName(slug),
      set: "original",
      style: "clay",
      category: normalizeCategorySlug(entry.extraJson?.category, slug),
      tags: entry.extraJson?.tags ?? buildTags(slug, ["clay", "original", "3d"]),
      dominantColor: meta.dominantColor,
      palette: meta.palette,
      preview: entry.previewWeb,
      png: entry.pngWeb,
      glb: entry.glbWeb,
      width: meta.width,
      height: meta.height,
      license: "ICONOVA Original License (Attribution Required)",
      licenseUrl: `${SITE_URL}/license`,
      author: "ICONOVA Studio",
      sourceRepo: "iconova/original",
      sourceUrl: SITE_URL,
      attributionText,
      attributionHtml,
      attributionRequired: true,
      createdAt: entry.extraJson?.createdAt ?? "2026-12-10",
      featured: entry.extraJson?.featured ?? Boolean(overrides.icons[slug]?.featured),
      description:
        entry.extraJson?.description ??
        `Original AI-crafted 3D clay ${toTitleName(slug).toLowerCase()} icon from the ICONOVA Studio collection.`,
      figmaUrl: "https://www.figma.com/community",
      modelUrl: entry.glbWeb,
      modelFormat: entry.glbWeb ? "glb" : undefined,
      modelSizeBytes: entry.glbSize,
    };

    icons.push(applyOverrides(baseRecord, overrides));
  }

  console.log(`  [original] Ingested ${icons.length} icons.`);

  const source: SourceSetRecord = {
    id: "original",
    name: "ICONOVA Original",
    author: "ICONOVA Studio",
    license: "ICONOVA Original License (Attribution Required)",
    licenseUrl: `${SITE_URL}/license`,
    repo: "iconova/original",
    sourceUrl: SITE_URL,
    attributionRequired: true,
    attributionText,
    attributionHtml,
    repackAllowed: true,
    style: "clay",
    count: icons.length,
    description:
      "First-party AI-crafted 3D clay icons and interactive GLB meshes created for ICONOVA. Kept separate from all third-party packs.",
  };

  return { icons, source };
}

async function ingest3diconsSet(
  config: IngestCliConfig,
  usedSlugs: Set<string>,
  overrides: OverridesFile,
): Promise<{ icons: UnifiedIconRecord[]; source: SourceSetRecord }> {
  console.log(
    `\n[2/3] Processing realvjy/3dicons (finishes: ${config.finishes3dIcons.join(", ")})...`,
  );

  const repoDir = path.join(VENDOR_DIR, "3dicons");
  const licensePath = path.join(repoDir, "LICENSE");
  assertLicenseNotice(licensePath, /CC0 1\.0 Universal|Statement of Purpose/i, "3dicons");

  const metaDir = path.join(repoDir, "content", "3dicons-meta");
  assertFileExists(metaDir, "Missing 3dicons metadata markdown directory");

  const rawCacheDir = path.join(CACHE_DIR, "3dicons", "raw");
  const rasterMetaDir = path.join(CACHE_DIR, "meta", "3dicons");
  const previewOutDir = path.join(PUBLIC_DIR, "previews", "3dicons");
  const pngOutDir = path.join(PUBLIC_DIR, "downloads", "3dicons");
  ensureDir(rawCacheDir);
  ensureDir(rasterMetaDir);
  ensureDir(previewOutDir);
  ensureDir(pngOutDir);

  const mdFiles = fs.readdirSync(metaDir).filter((f) => f.endsWith(".md")).sort();

  interface Prepared3DIcon {
    slug: string;
    name: string;
    finish: string;
    category: string;
    date: string;
    featured: boolean;
    sourceUrl: string;
    rawPngPath: string;
    previewOutPath: string;
    pngOutPath: string;
    metaCachePath: string;
    previewWeb: string;
    pngWeb: string;
  }

  const prepared: Prepared3DIcon[] = [];
  const downloadsToFetch: Array<{ url: string; dest: string }> = [];

  for (const mdFile of mdFiles) {
    const fm = parseMarkdownFrontmatter(
      fs.readFileSync(path.join(metaDir, mdFile), "utf8"),
    );
    const stem = toSlug(fm["file-slug"] || path.basename(mdFile, ".md"));
    const title = fm.title || toTitleName(stem);
    const rawCat = fm.category || "";
    const featured = fm.feature === "true";

    for (const finish of config.finishes3dIcons) {
      const cdnUrl = fm[finish];
      if (!cdnUrl || !cdnUrl.startsWith("http")) continue;

      const uniqueSlug = allocateUniqueSlug(`${stem}-${finish}`, "3dicons", usedSlugs);
      const rawPngPath = path.join(rawCacheDir, finish, `${stem}.png`);
      const previewFile = `${uniqueSlug}.webp`;
      const pngFile = `${uniqueSlug}.png`;

      downloadsToFetch.push({ url: cdnUrl, dest: rawPngPath });

      prepared.push({
        slug: uniqueSlug,
        name: `${title} (${toTitleName(finish)})`,
        finish,
        category: normalizeCategorySlug(rawCat, stem),
        date: "2026-11-15",
        featured: featured && finish === "clay",
        sourceUrl: "https://3dicons.co",
        rawPngPath,
        previewOutPath: path.join(previewOutDir, previewFile),
        pngOutPath: path.join(pngOutDir, pngFile),
        metaCachePath: path.join(rasterMetaDir, `${uniqueSlug}.json`),
        previewWeb: `/previews/3dicons/${previewFile}`,
        pngWeb: `/downloads/3dicons/${pngFile}`,
      });
    }
  }

  const missingCache = downloadsToFetch.filter(
    (d) => !fs.existsSync(d.dest) || fs.statSync(d.dest).size === 0,
  );
  if (missingCache.length > 0) {
    if (config.skipNetwork) {
      throw new Error(
        `--skip-network enabled, but ${missingCache.length} 3dicons PNGs are missing from ${rawCacheDir}.`,
      );
    }
    console.log(`  [download] Fetching ${missingCache.length} self-hosted 3dicons PNGs...`);
    let downloaded = 0;
    const dlConcurrency = 12;
    let cursor = 0;
    await Promise.all(
      Array.from({ length: dlConcurrency }, async () => {
        while (cursor < missingCache.length) {
          const idx = cursor;
          cursor += 1;
          const item = missingCache[idx];
          await downloadWithRetry(item.url, item.dest);
          downloaded += 1;
          if (downloaded % 40 === 0 || downloaded === missingCache.length) {
            console.log(`  [download] ${downloaded}/${missingCache.length} downloaded`);
          }
        }
      }),
    );
  } else {
    console.log(`  [cache] All ${downloadsToFetch.length} 3dicons source PNGs cached locally.`);
  }

  const rasterTasks: RasterWorkItem[] = prepared.map((item) => ({
    kind: "png",
    inputPath: item.rawPngPath,
    previewOutPath: item.previewOutPath,
    pngOutPath: item.pngOutPath,
    metaCachePath: item.metaCachePath,
    targetPngSize: 1000,
  }));

  await runRasterTasksParallel(rasterTasks, config.workers, config.force);

  const attributionText = "3dicons by Vijay Verma (https://3dicons.co) — CC0 1.0 Public Domain";
  const attributionHtml =
    '<a href="https://3dicons.co">3dicons</a> by Vijay Verma (<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>)';

  const icons: UnifiedIconRecord[] = prepared.map((item) => {
    const meta = readCachedMeta(item.metaCachePath);
    const style = item.finish === "clay" ? "clay" : "3d-color";
    const record: UnifiedIconRecord = {
      slug: item.slug,
      name: item.name,
      set: "3dicons",
      style,
      category: item.category,
      tags: buildTags(item.slug, ["3dicons", item.finish, item.category]),
      dominantColor: meta.dominantColor,
      palette: meta.palette,
      preview: item.previewWeb,
      png: item.pngWeb,
      width: meta.width,
      height: meta.height,
      license: "CC0-1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      author: "Vijay Verma",
      sourceRepo: "realvjy/3dicons",
      sourceUrl: "https://github.com/realvjy/3dicons",
      attributionText,
      attributionHtml,
      attributionRequired: false,
      modifiedNote: "Self-hosted PNG download and 500×500 WebP preview generated by ICONOVA.",
      createdAt: item.date,
      featured: item.featured,
      description: `${item.name} from the open-source 3dicons CC0 library by Vijay Verma, self-hosted as a transparent PNG and 500×500 WebP preview.`,
    };
    return applyOverrides(record, overrides);
  });

  console.log(`  [3dicons] Ingested ${icons.length} icons.`);

  const source: SourceSetRecord = {
    id: "3dicons",
    name: "3dicons (Vijay Verma)",
    author: "Vijay Verma",
    license: "CC0-1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    repo: "realvjy/3dicons",
    sourceUrl: "https://github.com/realvjy/3dicons",
    attributionRequired: false,
    attributionText,
    attributionHtml,
    repackAllowed: true,
    style: "clay",
    count: icons.length,
    description: `Open-source Blender-crafted 3D icons in ${config.finishes3dIcons.join(" & ")} finishes. Dedicated to CC0 1.0 public domain and self-hosted on ICONOVA.`,
    modifiedNote: "Converted to 500×500 WebP previews and self-hosted 1000px transparent PNGs.",
  };

  return { icons, source };
}

async function ingestIconsoukSet(
  config: IngestCliConfig,
  usedSlugs: Set<string>,
  overrides: OverridesFile,
): Promise<{ icons: UnifiedIconRecord[]; source: SourceSetRecord }> {
  const defaultPalette = config.iconsoukDefaultPalette;
  console.log(
    `\n[3/3] Processing Novissium/iconsouk-soft-3d (default raster palette: ${defaultPalette}, SVGs: all 8 palettes)...`,
  );

  const repoDir = path.join(VENDOR_DIR, "iconsouk-soft-3d");
  assertLicenseNotice(
    path.join(repoDir, "LICENSE"),
    /Attribution 4\.0 International|Creative Commons/i,
    "iconsouk-soft-3d",
  );
  assertLicenseNotice(
    path.join(repoDir, "README.md"),
    /Icons:\s*Soft 3D from iconsouk\.com/i,
    "iconsouk-soft-3d",
  );

  const svgRoot = path.join(repoDir, "svg");
  const defaultSvgRoot = path.join(svgRoot, defaultPalette);
  assertFileExists(defaultSvgRoot, `Missing palette folder "${defaultPalette}"`);

  // Walk defaultPalette folder deterministically
  const relFiles: string[] = [];
  function walkSvg(dir: string) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) walkSvg(abs);
      else if (ent.name.endsWith(".svg")) {
        relFiles.push(path.relative(defaultSvgRoot, abs).replace(/\\/g, "/"));
      }
    }
  }
  walkSvg(defaultSvgRoot);
  relFiles.sort();

  const previewOutDir = path.join(PUBLIC_DIR, "previews", "iconsouk");
  const pngOutDir = path.join(PUBLIC_DIR, "downloads", "iconsouk");
  const publicSvgRoot = path.join(PUBLIC_DIR, "svgs", "iconsouk");
  const rasterMetaDir = path.join(CACHE_DIR, "meta", "iconsouk");

  ensureDir(previewOutDir);
  ensureDir(pngOutDir);
  ensureDir(rasterMetaDir);
  for (const palette of ICONSOUK_PALETTES) {
    ensureDir(path.join(publicSvgRoot, palette));
  }

  interface PreparedIconsouk {
    slug: string;
    stem: string;
    title: string;
    category: string;
    relFolder: string;
    defaultSvgInput: string;
    previewOutPath: string;
    pngOutPath: string;
    metaCachePath: string;
    previewWeb: string;
    pngWeb: string;
    defaultSvgWeb: string;
    svgPalettes: Record<string, string>;
  }

  const prepared: PreparedIconsouk[] = [];
  const copyJobs: Array<{ src: string; dest: string }> = [];

  // Pre-index existing destination SVG filenames per palette in memory for fast idempotency
  const existingByPalette = new Map<string, Set<string>>();
  for (const palette of ICONSOUK_PALETTES) {
    const dir = path.join(publicSvgRoot, palette);
    existingByPalette.set(palette, new Set(fs.readdirSync(dir)));
  }

  for (const rel of relFiles) {
    const parsed = path.posix.parse(rel);
    const stemSlug = toSlug(parsed.name);
    const folderParts = parsed.dir.split("/").filter(Boolean);
    const folderCategory = folderParts[folderParts.length - 1] || folderParts[0] || "general";
    const uniqueSlug = allocateUniqueSlug(stemSlug, "iconsouk", usedSlugs);

    const svgPalettes: Record<string, string> = {};
    const destName = `${uniqueSlug}.svg`;
    for (const palette of ICONSOUK_PALETTES) {
      const srcSvg = path.join(svgRoot, palette, rel);
      const destSvg = path.join(publicSvgRoot, palette, destName);
      if (fs.existsSync(srcSvg)) {
        if (config.force || !existingByPalette.get(palette)?.has(destName)) {
          copyJobs.push({ src: srcSvg, dest: destSvg });
        }
        svgPalettes[palette] = `/svgs/iconsouk/${palette}/${destName}`;
      }
    }

    prepared.push({
      slug: uniqueSlug,
      stem: stemSlug,
      title: toTitleName(stemSlug),
      category: normalizeCategorySlug(folderCategory, stemSlug),
      relFolder: folderCategory,
      defaultSvgInput: path.join(defaultSvgRoot, rel),
      previewOutPath: path.join(previewOutDir, `${uniqueSlug}.webp`),
      pngOutPath: path.join(pngOutDir, `${uniqueSlug}.png`),
      metaCachePath: path.join(rasterMetaDir, `${uniqueSlug}.json`),
      previewWeb: `/previews/iconsouk/${uniqueSlug}.webp`,
      pngWeb: `/downloads/iconsouk/${uniqueSlug}.png`,
      defaultSvgWeb: `/svgs/iconsouk/${defaultPalette}/${uniqueSlug}.svg`,
      svgPalettes,
    });
  }

  if (copyJobs.length > 0) {
    console.log(`  [svgs] Copying ${copyJobs.length} missing palette SVGs concurrently...`);
    let copyIdx = 0;
    const copyConcurrency = 48;
    await Promise.all(
      Array.from({ length: copyConcurrency }, async () => {
        while (copyIdx < copyJobs.length) {
          const i = copyIdx;
          copyIdx += 1;
          await fs.promises.copyFile(copyJobs[i].src, copyJobs[i].dest);
        }
      }),
    );
  }

  console.log(
    `  [svgs] Self-hosted ${prepared.length} icons × 8 palettes (${copyJobs.length} newly copied).`,
  );

  const rasterTasks: RasterWorkItem[] = prepared.map((item) => ({
    kind: "svg",
    inputPath: item.defaultSvgInput,
    previewOutPath: item.previewOutPath,
    pngOutPath: item.pngOutPath,
    metaCachePath: item.metaCachePath,
    targetPngSize: 1000,
  }));

  await runRasterTasksParallel(rasterTasks, config.workers, config.force);

  const exactAttributionCore =
    "Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com)";
  const ccByLink = "https://creativecommons.org/licenses/by/4.0/";
  const modifiedNote =
    "Files converted from 24×24 SVG and resized to 500×500 WebP / 1000×1000 PNG.";
  const attributionText = `${exactAttributionCore} | Licensed under CC BY 4.0 (${ccByLink}) | ${modifiedNote}`;
  const attributionHtml = `Icons: Soft 3D from <a href="https://iconsouk.com">iconsouk.com</a> – by <a href="https://novissium.com">Novissium</a> (<a href="https://novissium.com">novissium.com</a>) · <a href="${ccByLink}">CC BY 4.0</a> (${modifiedNote})`;

  const icons: UnifiedIconRecord[] = prepared.map((item, idx) => {
    const meta = readCachedMeta(item.metaCachePath);
    const record: UnifiedIconRecord = {
      slug: item.slug,
      name: item.title,
      set: "iconsouk-soft-3d",
      style: "soft",
      category: item.category,
      tags: buildTags(item.stem, ["soft-3d", "iconsouk", item.relFolder, defaultPalette]),
      dominantColor: meta.dominantColor,
      palette: meta.palette,
      preview: item.previewWeb,
      png: item.pngWeb,
      svg: item.defaultSvgWeb,
      width: meta.width,
      height: meta.height,
      license: "CC BY 4.0",
      licenseUrl: ccByLink,
      author: "Novissium",
      sourceRepo: "Novissium/iconsouk-soft-3d",
      sourceUrl: "https://github.com/Novissium/iconsouk-soft-3d",
      attributionText,
      attributionHtml,
      attributionRequired: true,
      modifiedNote,
      createdAt: "2026-11-01",
      featured: idx < 4,
      description: `Soft rounded 3D ${item.title.toLowerCase()} icon from Iconsouk Soft 3D by Novissium. Switch across 8 color palettes in the live preview and download SVG or 1000px transparent PNG.`,
      defaultPalette,
      availablePalettes: [...ICONSOUK_PALETTES],
      svgPalettes: item.svgPalettes,
    };
    return applyOverrides(record, overrides);
  });

  console.log(`  [iconsouk-soft-3d] Ingested ${icons.length} icons.`);

  const source: SourceSetRecord = {
    id: "iconsouk-soft-3d",
    name: "Iconsouk Soft 3D",
    author: "Novissium",
    license: "CC BY 4.0",
    licenseUrl: ccByLink,
    repo: "Novissium/iconsouk-soft-3d",
    sourceUrl: "https://github.com/Novissium/iconsouk-soft-3d",
    attributionRequired: true,
    attributionText,
    attributionHtml,
    repackAllowed: true,
    style: "soft",
    count: icons.length,
    defaultPalette,
    palettes: [...ICONSOUK_PALETTES],
    description:
      "2,550 soft, rounded 3D vector icons across 8 curated color palettes. Cobalt default is pre-rasterized to WebP/PNG while all 8 palettes remain live-switchable as SVG + on-demand PNG.",
    modifiedNote,
  };

  return { icons, source };
}

async function main() {
  const config = parseCliArgs(process.argv.slice(2));
  if (config.isWorker && config.workerTaskFile) {
    await runWorkerMode(config.workerTaskFile);
    return;
  }

  console.log("=== ICONOVA Asset Ingestion Pipeline (Phase 1) ===");
  console.log(`  3dicons finishes : ${config.finishes3dIcons.join(", ")}`);
  console.log(`  iconsouk default : ${config.iconsoukDefaultPalette}`);
  console.log(`  workers          : ${config.workers}`);

  const overrides = readOverrides();
  const usedSlugs = new Set<string>();
  const allIcons: UnifiedIconRecord[] = [];
  const allSources: SourceSetRecord[] = [];

  const shouldRun = (id: string) => !config.onlySets || config.onlySets.has(id);

  if (shouldRun("original")) {
    const res = await ingestOriginalSet(usedSlugs, overrides);
    allIcons.push(...res.icons);
    allSources.push(res.source);
  }

  if (shouldRun("3dicons")) {
    const res = await ingest3diconsSet(config, usedSlugs, overrides);
    allIcons.push(...res.icons);
    allSources.push(res.source);
  }

  if (shouldRun("iconsouk-soft-3d")) {
    const res = await ingestIconsoukSet(config, usedSlugs, overrides);
    allIcons.push(...res.icons);
    allSources.push(res.source);
  }

  // Deterministic ordering: newest first, then original -> 3dicons -> iconsouk, then slug
  const setOrder: Record<string, number> = {
    original: 0,
    "3dicons": 1,
    "iconsouk-soft-3d": 2,
  };
  allIcons.sort((a, b) => {
    const dateDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (dateDiff !== 0) return dateDiff;
    const setDiff = (setOrder[a.set] ?? 9) - (setOrder[b.set] ?? 9);
    if (setDiff !== 0) return setDiff;
    return a.slug.localeCompare(b.slug);
  });

  ensureDir(DATA_DIR);
  fs.writeFileSync(ICONS_JSON_PATH, `${JSON.stringify(allIcons, null, 2)}\n`);
  fs.writeFileSync(SOURCES_JSON_PATH, `${JSON.stringify(allSources, null, 2)}\n`);

  // Compact client search/tray index (served statically to keep RSC HTML lean)
  const searchIndex = allIcons.map((icon) => ({
    slug: icon.slug,
    name: icon.name,
    set: icon.set,
    style: icon.style,
    category: icon.category,
    tags: icon.tags.slice(0, 6),
    dominantColor: icon.dominantColor,
    preview: icon.preview,
    png: icon.png,
    svg: icon.svg,
    glb: icon.glb,
    modelUrl: icon.modelUrl,
    modelFormat: icon.modelFormat,
    license: icon.license,
    author: icon.author,
    attributionText: icon.attributionText,
    createdAt: icon.createdAt,
  }));
  fs.writeFileSync(PUBLIC_SEARCH_INDEX_PATH, JSON.stringify(searchIndex));

  console.log("\n=== Ingestion Summary ===");
  for (const s of allSources) {
    console.log(`  - ${s.name} (${s.id}): ${s.count} icons [${s.license}]`);
  }
  console.log(`  TOTAL: ${allIcons.length} icons written to data/icons.json`);
}

main().catch((err) => {
  console.error("\nINGESTION FAILED:", err);
  process.exit(1);
});
