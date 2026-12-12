import fs from "node:fs";
import path from "node:path";
import icons2DData from "@/data/icons-2d.json";
import setsMetaData from "@/data/icons-2d-sets.json";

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

const ICONS_2D: Icon2DItem[] = icons2DData as Icon2DItem[];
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
  const relative = icon.svgPath.replace(/^\/+/, "");
  const fullPath = path.join(process.cwd(), "public", relative);
  if (!fs.existsSync(fullPath)) {
    return "";
  }
  return fs.readFileSync(fullPath, "utf8");
}
