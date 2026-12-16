export function toSlug(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function toTitleName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/**
 * Resolves slug collisions across sets deterministically by keeping the first
 * unclaimed slug and prefixing subsequent collisions with the source set slug.
 */
export function allocateUniqueSlug(
  rawSlug: string,
  setSlug: string,
  usedSlugs: Set<string>,
): string {
  const base = toSlug(rawSlug) || "icon";
  const prefix = toSlug(setSlug) || "pack";

  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }

  const prefixed = base.startsWith(`${prefix}-`) ? base : `${prefix}-${base}`;
  if (!usedSlugs.has(prefixed)) {
    usedSlugs.add(prefixed);
    return prefixed;
  }

  let suffix = 2;
  while (usedSlugs.has(`${prefixed}-${suffix}`)) {
    suffix += 1;
  }
  const unique = `${prefixed}-${suffix}`;
  usedSlugs.add(unique);
  return unique;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function colorSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

/**
 * Extracts a dominant hex color and up to 5 distinct swatch colors from an
 * RGBA pixel buffer (e.g. a 32x32 downscaled thumbnail with alpha channel).
 */
export function extractDominantPaletteFromRgba(
  rgba: Uint8Array | Buffer,
  fallbackHex = "#8B5CF6",
): { dominantColor: string; palette: string[] } {
  const step = 24;
  const buckets = new Map<
    string,
    { weight: number; rSum: number; gSum: number; bSum: number; count: number }
  >();

  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a < 28) continue;

    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];

    const qr = Math.floor(r / step);
    const qg = Math.floor(g / step);
    const qb = Math.floor(b / step);
    const key = `${qr}:${qg}:${qb}`;

    const sat = colorSaturation(r, g, b);
    const alphaWeight = a / 255;
    // Slightly prioritize chromatic swatches over pure near-white specular highlights
    const chromaBoost = sat > 0.15 ? 1.8 : 0.75;
    const weight = alphaWeight * chromaBoost;

    const existing = buckets.get(key);
    if (existing) {
      existing.weight += weight;
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
    } else {
      buckets.set(key, { weight, rSum: r, gSum: g, bSum: b, count: 1 });
    }
  }

  if (buckets.size === 0) {
    return { dominantColor: fallbackHex, palette: [fallbackHex] };
  }

  const ranked = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
  const swatches: string[] = [];

  for (const bucket of ranked) {
    const avgR = bucket.rSum / bucket.count;
    const avgG = bucket.gSum / bucket.count;
    const avgB = bucket.bSum / bucket.count;
    const hex = rgbToHex(avgR, avgG, avgB);
    if (!swatches.includes(hex)) {
      swatches.push(hex);
    }
    if (swatches.length >= 5) break;
  }

  return {
    dominantColor: swatches[0] ?? fallbackHex,
    palette: swatches.length > 0 ? swatches : [fallbackHex],
  };
}

const FOLDER_CATEGORY_MAP: Record<string, string> = {
  comm: "communication",
  communication: "communication",
  chat: "communication",
  currency: "finance",
  money: "finance",
  "money-coin": "finance",
  finance: "finance",
  security: "security",
  shield: "security",
  startup: "startup",
  business: "startup",
  dev: "development",
  development: "development",
  devices: "devices",
  ui: "interface",
  interface: "interface",
  edu: "education",
  shop: "shopping",
  commerce: "shopping",
  health: "health",
  weather: "weather",
  travel: "travel",
  food: "food",
  animals: "animals",
  nature: "nature",
  people: "people",
  arrows: "arrows",
  buildings: "buildings",
  charts: "charts",
  events: "events",
  files: "files",
  house: "home",
  kitchen: "home",
  light: "design",
  media: "media",
  mobility: "transport",
  office: "office",
  science: "science",
  shapes: "shapes",
  sport: "sports",
  text: "typography",
  tools: "tools",
  wear: "fashion",
  // 3dicons upstream category cleanup
  a: "general",
  misc: "general",
  icons: "general",
  at: "communication",
  phone: "communication",
  player: "media",
  playre: "media",
  document: "files",
  user: "people",
  art: "design",
  content: "design",
  social: "communication",
};

export function normalizeCategorySlug(rawCategory: string | undefined, slug = ""): string {
  const cleaned = toSlug(rawCategory ?? "");
  if (cleaned && FOLDER_CATEGORY_MAP[cleaned]) {
    const mapped = FOLDER_CATEGORY_MAP[cleaned];
    if (mapped !== "general") return mapped;
  } else if (cleaned) {
    return cleaned;
  }

  if (/(coin|wallet|money|bank|dollar|chart|card)/.test(slug)) return "finance";
  if (/(lock|shield|key|guard|verify)/.test(slug)) return "security";
  if (/(chat|mail|bell|phone|mic|video|message|cloud|at)/.test(slug)) return "communication";
  if (/(rocket|bulb|idea|target|trophy|medal|fire)/.test(slug)) return "startup";
  return "general";
}

export function buildTags(
  slug: string,
  extra: Array<string | undefined> = [],
  limit = 10,
): string[] {
  const set = new Set<string>();
  for (const part of slug.split("-")) {
    if (part.length > 1) set.add(part.toLowerCase());
  }
  for (const item of extra) {
    if (!item) continue;
    const norm = toSlug(item);
    if (norm.length > 1) set.add(norm);
  }
  return Array.from(set).slice(0, limit);
}
