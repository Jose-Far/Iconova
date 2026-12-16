import sourcesData from "@/data/sources.json";
import { resolveAssetUrl } from "./env";
import { normalizeSiteDomain, SITE_URL, type CategorySlug } from "./site";

export interface IconItem {
  slug: string;
  name: string;
  set: string;
  style: string;
  category: CategorySlug;
  tags: string[];
  dominantColor?: string;
  palette?: string[];
  description?: string;
  preview: string;
  png: string;
  svg?: string;
  glb?: string;
  width?: number;
  height?: number;
  figmaUrl?: string;
  modelUrl?: string;
  modelFormat?: "glb" | "gltf" | "obj" | "stl" | "fbx" | "usdz";
  modelSizeBytes?: number;
  author?: string;
  license?: string;
  licenseUrl?: string;
  sourceRepo?: string;
  sourceUrl?: string;
  attributionText?: string;
  attributionHtml?: string;
  attributionRequired?: boolean;
  modifiedNote?: string;
  defaultPalette?: string;
  availablePalettes?: string[];
  svgPalettes?: Record<string, string>;
  createdAt: string;
  featured?: boolean;
  published?: boolean;
}

export interface SourceSetMeta {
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

const RAW_SOURCES: SourceSetMeta[] = sourcesData as SourceSetMeta[];

const SOURCES: SourceSetMeta[] = RAW_SOURCES.map((s) => ({
  ...s,
  licenseUrl: normalizeSiteDomain(s.licenseUrl) || `${SITE_URL}/license`,
  sourceUrl: normalizeSiteDomain(s.sourceUrl) || SITE_URL,
  attributionText: normalizeSiteDomain(s.attributionText),
  attributionHtml: normalizeSiteDomain(s.attributionHtml),
}));

export function getAllSources(): SourceSetMeta[] {
  return SOURCES;
}

export function getSourceById(setId: string): SourceSetMeta | undefined {
  return SOURCES.find((s) => s.id === setId);
}

export function getIconAltText(name: string, style = "clay"): string {
  return `3D ${name.toLowerCase()} icon, ${style} style, transparent PNG`;
}

export { resolveAssetUrl };
