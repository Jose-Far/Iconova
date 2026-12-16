import fs from "node:fs";
import path from "node:path";
import { resolveAssetUrl } from "./env";
import {
  CATEGORIES,
  CATEGORY_LIST,
  getCategoryMetadata,
  normalizeSiteDomain,
  type CategoryInfo,
} from "./site";
import {
  getAllSources as getRawSources,
  type IconItem,
  type SourceSetMeta,
} from "./sources";

export { getIconAltText, getSourceById, resolveAssetUrl, type IconItem, type SourceSetMeta } from "./sources";

const ICONS_JSON_PATH = path.join(process.cwd(), "data", "icons.json");
const OVERRIDES_JSON_PATH = path.join(process.cwd(), "data", "overrides.json");

interface OverrideEntry {
  published?: boolean;
  featured?: boolean;
  name?: string;
  category?: string;
  tags?: string[];
  description?: string;
  createdAt?: string;
}

let cachedIcons: IconItem[] | null = null;
let cachedIconsMtime = -1;
let cachedOverridesMtime = -1;

function loadOverridesMap(): Record<string, OverrideEntry> {
  if (!fs.existsSync(OVERRIDES_JSON_PATH)) return {};
  const raw = fs.readFileSync(OVERRIDES_JSON_PATH, "utf8");
  const parsed = JSON.parse(raw) as { icons?: Record<string, OverrideEntry> };
  return parsed.icons ?? {};
}

function hydrateIcon(icon: IconItem, override?: OverrideEntry): IconItem {
  const svgPalettes = icon.svgPalettes
    ? Object.fromEntries(
        Object.entries(icon.svgPalettes).map(([k, v]) => [k, resolveAssetUrl(v)]),
      )
    : undefined;

  return {
    ...icon,
    name: override?.name ?? icon.name,
    category: override?.category ?? icon.category,
    tags: override?.tags ?? icon.tags,
    description: override?.description ?? icon.description,
    featured: override?.featured ?? icon.featured,
    published: override?.published ?? icon.published ?? true,
    createdAt: override?.createdAt ?? icon.createdAt,
    preview: resolveAssetUrl(icon.preview),
    png: resolveAssetUrl(icon.png),
    svg: icon.svg ? resolveAssetUrl(icon.svg) : undefined,
    glb: icon.glb ? resolveAssetUrl(icon.glb) : undefined,
    modelUrl: icon.modelUrl ? resolveAssetUrl(icon.modelUrl) : undefined,
    svgPalettes,
    licenseUrl: icon.licenseUrl ? normalizeSiteDomain(icon.licenseUrl) : undefined,
    sourceUrl: icon.sourceUrl ? normalizeSiteDomain(icon.sourceUrl) : undefined,
    attributionText: icon.attributionText
      ? normalizeSiteDomain(icon.attributionText)
      : undefined,
    attributionHtml: icon.attributionHtml
      ? normalizeSiteDomain(icon.attributionHtml)
      : undefined,
  };
}

function loadIcons(): IconItem[] {
  const iconsStat = fs.statSync(ICONS_JSON_PATH);
  const overridesStat = fs.existsSync(OVERRIDES_JSON_PATH)
    ? fs.statSync(OVERRIDES_JSON_PATH).mtimeMs
    : 0;

  if (
    cachedIcons &&
    iconsStat.mtimeMs === cachedIconsMtime &&
    overridesStat === cachedOverridesMtime
  ) {
    return cachedIcons;
  }

  const raw = fs.readFileSync(ICONS_JSON_PATH, "utf8");
  const overrides = loadOverridesMap();
  const parsed = JSON.parse(raw) as IconItem[];

  cachedIcons = parsed.map((icon) => hydrateIcon(icon, overrides[icon.slug]));
  cachedIconsMtime = iconsStat.mtimeMs;
  cachedOverridesMtime = overridesStat;
  return cachedIcons;
}

export function getAllIcons(options?: { includeUnpublished?: boolean }): IconItem[] {
  const list = options?.includeUnpublished
    ? loadIcons()
    : loadIcons().filter((icon) => icon.published !== false);

  return [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getAllIconSummaries(options?: {
  includeUnpublished?: boolean;
}): IconItem[] {
  return getAllIcons(options).map((icon) => ({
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
    width: icon.width,
    height: icon.height,
    figmaUrl: icon.figmaUrl,
    modelUrl: icon.modelUrl,
    modelFormat: icon.modelFormat,
    modelSizeBytes: icon.modelSizeBytes,
    author: icon.author,
    license: icon.license,
    licenseUrl: icon.licenseUrl,
    sourceRepo: icon.sourceRepo,
    sourceUrl: icon.sourceUrl,
    attributionText: icon.attributionText,
    attributionHtml: icon.attributionHtml,
    attributionRequired: icon.attributionRequired,
    modifiedNote: icon.modifiedNote,
    createdAt: icon.createdAt,
    featured: icon.featured,
    published: icon.published,
    description: icon.description,
  }));
}

export function getFeaturedIcons(): IconItem[] {
  const published = getAllIconSummaries();
  const featured = published.filter((icon) => Boolean(icon.featured));
  return featured.length > 0 ? featured : published.slice(0, 12);
}

export function getPopularIcons(limit = 16): IconItem[] {
  const published = getAllIconSummaries();
  // Surface a crisp mix across 3dicons and iconsouk-soft-3d highlights
  const threeD = published.filter((i) => i.set === "3dicons").slice(0, Math.ceil(limit / 2));
  const soft = published
    .filter((i) => i.set === "iconsouk-soft-3d")
    .slice(0, Math.floor(limit / 2));
  const merged: IconItem[] = [];
  for (let i = 0; i < Math.max(threeD.length, soft.length); i++) {
    if (threeD[i]) merged.push(threeD[i]);
    if (soft[i]) merged.push(soft[i]);
  }
  return merged.slice(0, limit);
}

export function getNewestIcons(limit = 16): IconItem[] {
  return getAllIconSummaries().slice(0, limit);
}

export function getAllSources(): SourceSetMeta[] {
  const published = getAllIconSummaries();
  const countBySet = new Map<string, number>();
  for (const icon of published) {
    countBySet.set(icon.set, (countBySet.get(icon.set) ?? 0) + 1);
  }
  return getRawSources()
    .map((s) => ({
      ...s,
      count: countBySet.get(s.id) ?? 0,
    }))
    .filter((s) => s.count > 0);
}

export function getIconBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean },
): IconItem | undefined {
  const match = loadIcons().find((icon) => icon.slug === slug);
  if (!match) return undefined;
  if (!options?.includeUnpublished && match.published === false) {
    return undefined;
  }
  return match;
}

export function getIconsBySet(setId: string): IconItem[] {
  return getAllIcons().filter((icon) => icon.set === setId);
}

export function getCategories(): Array<CategoryInfo & { count: number }> {
  const icons = getAllIconSummaries();
  const counts = new Map<string, number>();
  for (const icon of icons) {
    counts.set(icon.category, (counts.get(icon.category) ?? 0) + 1);
  }

  const orderedSlugs: string[] = [
    ...CATEGORY_LIST.map((c) => c.slug),
    ...Array.from(counts.keys()).filter((slug) => !(slug in CATEGORIES)).sort(),
  ];

  return orderedSlugs
    .filter((slug) => (counts.get(slug) ?? 0) > 0)
    .map((slug) => ({
      ...getCategoryMetadata(slug),
      count: counts.get(slug) ?? 0,
    }));
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  const hasIcons = getAllIconSummaries().some((icon) => icon.category === slug);
  if (hasIcons || slug in CATEGORIES) {
    return getCategoryMetadata(slug);
  }
  return undefined;
}

export function getIconsByCategory(category: string): IconItem[] {
  return getAllIconSummaries().filter((icon) => icon.category === category);
}

export function getRelated(icon: IconItem, limit = 6): IconItem[] {
  return getAllIconSummaries()
    .filter((item) => item.category === icon.category && item.slug !== icon.slug)
    .slice(0, limit);
}

export function getStyleSummary(): Array<{ id: string; label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const icon of getAllIconSummaries()) {
    const key = icon.style || "clay";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const labels: Record<string, string> = {
    clay: "Clay",
    "3d-color": "Color 3D",
    soft: "Soft 3D",
  };
  return Array.from(counts.entries())
    .map(([id, count]) => ({
      id,
      label: labels[id] ?? id,
      count,
    }))
    .sort((a, b) => b.count - a.count);
}
