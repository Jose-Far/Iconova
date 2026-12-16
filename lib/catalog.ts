import type { IconItem } from "./sources";

export interface IconVariantOption {
  key: string;
  label: string;
  item: IconItem;
}

export interface GroupedIconEntry {
  groupId: string;
  displayName: string;
  primary: IconItem;
  variants: IconVariantOption[];
}

const TYPO_MAP: Array<[RegExp, string]> = [
  [/\bCalender\b/g, "Calendar"],
  [/\bSheild\b/g, "Shield"],
  [/\bEtheruem\b/g, "Ethereum"],
  [/^3d\b/i, "3D"],
];

export function normalizeDisplayName(rawName: string): string {
  let clean = rawName
    .replace(/\s*\((Clay|Color|Gradient|Premium)\)$/i, "")
    .trim();
  for (const [pattern, replacement] of TYPO_MAP) {
    clean = clean.replace(pattern, replacement);
  }
  return clean;
}

export function getVariantStem(icon: IconItem): string {
  if (icon.set === "3dicons") {
    return icon.slug.replace(/-(clay|color|gradient|premium)$/i, "");
  }
  return icon.slug;
}

export function getVariantLabel(icon: IconItem): string {
  if (icon.set === "3dicons") {
    if (icon.slug.endsWith("-color")) return "Color";
    if (icon.slug.endsWith("-clay")) return "Clay";
    if (icon.slug.endsWith("-gradient")) return "Gradient";
    if (icon.slug.endsWith("-premium")) return "Premium";
  }
  return icon.style === "soft" ? "Soft 3D" : "3D";
}

/**
 * Collapses finish variants (e.g. 3dicons Clay + Color) into one card entry
 * while preserving each variant's full IconItem, download URL, and attribution.
 */
export function groupIconsByVariant(icons: IconItem[]): GroupedIconEntry[] {
  const groups = new Map<string, IconItem[]>();
  const orderedKeys: string[] = [];

  for (const icon of icons) {
    const stem = getVariantStem(icon);
    const key = icon.set === "3dicons" ? `${icon.set}:${stem}` : `single:${icon.slug}`;
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(icon);
    } else {
      groups.set(key, [icon]);
      orderedKeys.push(key);
    }
  }

  return orderedKeys.map((key) => {
    const items = groups.get(key)!;
    // Prefer Clay as the default primary variant if both exist
    const sorted = [...items].sort((a, b) => {
      const rank = (it: IconItem) => (it.slug.endsWith("-clay") ? 0 : 1);
      return rank(a) - rank(b);
    });
    const primary = sorted[0];
    return {
      groupId: key,
      displayName: normalizeDisplayName(primary.name),
      primary,
      variants: sorted.map((item) => ({
        key: item.slug.endsWith("-color")
          ? "color"
          : item.slug.endsWith("-clay")
            ? "clay"
            : item.style || "default",
        label: getVariantLabel(item),
        item,
      })),
    };
  });
}

export interface FacetedFilterResult<T> {
  baseMatching: T[];
  filtered: T[];
  allCount: number;
  facetCounts: Record<string, number>;
}

/**
 * Computes search-filtered items, category/set chip counts, All count, and
 * final visible slice from one consistent list so displayed numbers always match.
 */
export function computeFacetedCatalog<T>(params: {
  items: T[];
  selectedFacet: string;
  getFacet: (item: T) => string;
  matchesFilter: (item: T) => boolean;
}): FacetedFilterResult<T> {
  const baseMatching = params.items.filter(params.matchesFilter);
  const facetCounts: Record<string, number> = {};

  for (const item of baseMatching) {
    const facet = params.getFacet(item);
    facetCounts[facet] = (facetCounts[facet] ?? 0) + 1;
  }

  const filtered =
    params.selectedFacet === "all"
      ? baseMatching
      : baseMatching.filter((item) => params.getFacet(item) === params.selectedFacet);

  return {
    baseMatching,
    filtered,
    allCount: baseMatching.length,
    facetCounts,
  };
}
