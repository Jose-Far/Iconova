import fs from "node:fs";
import path from "node:path";
import icons2DData from "@/data/icons-2d.json";
import setsMetaData from "@/data/icons-2d-sets.json";
import { resolveAssetUrl } from "./env";

export interface Icon2DItem {
  slug: string;
  name: string;
  set: string;
  license: string;
  sourceUrl: string;
  tags: string[];
  svgPath: string;
}

export interface Icon2DSetInfo {
  id: string;
  name: string;
  license: string;
  attributionRequired: boolean;
  sourceRepo: string;
  sourceUrl: string;
  count: number;
}

const RAW_ICONS_2D: Icon2DItem[] = icons2DData as Icon2DItem[];
const ICONS_2D: Icon2DItem[] = RAW_ICONS_2D.map((item) => ({
  ...item,
  svgPath: resolveAssetUrl(item.svgPath),
}));
const SETS_2D: Icon2DSetInfo[] = setsMetaData as Icon2DSetInfo[];

export function getAll2DIcons(): Icon2DItem[] {
  return ICONS_2D;
}

export function get2DIconBySlug(slug: string): Icon2DItem | undefined {
  return ICONS_2D.find((item) => item.slug === slug);
}

export function get2DSets(): Icon2DSetInfo[] {
  return SETS_2D;
}

export function get2DSetById(id: string): Icon2DSetInfo | undefined {
  return SETS_2D.find((set) => set.id === id);
}

export function getRelated2DIcons(icon: Icon2DItem, limit = 12): Icon2DItem[] {
  return ICONS_2D.filter(
    (item) => item.set === icon.set && item.slug !== icon.slug,
  ).slice(0, limit);
}

export function read2DSvgContent(icon: Icon2DItem): string {
  // Strip optional CDN base URL so local disk fallback still reads from public/icons-2d
  const withoutOrigin = icon.svgPath.replace(/^https?:\/\/[^/]+/i, "");
  const relative = withoutOrigin.replace(/^\/+/, "");
  if (!relative.startsWith("icons-2d/") || relative.includes("..")) {
    return "";
  }
  const subPath = relative.slice("icons-2d/".length);
  const fullPath = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    "public",
    "icons-2d",
    subPath,
  );
  if (!fs.existsSync(fullPath)) {
    return "";
  }
  return fs.readFileSync(fullPath, "utf8");
}
