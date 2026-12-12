import iconsData from "@/data/icons.json";
import { CATEGORIES, CATEGORY_LIST, type CategoryInfo, type CategorySlug } from "./site";

export interface IconItem {
  slug: string;
  name: string;
  category: CategorySlug;
  tags: string[];
  description: string;
  preview: string;
  png: string;
  figmaUrl?: string;
  modelUrl?: string;
  modelFormat?: "glb" | "gltf" | "obj" | "stl" | "fbx" | "usdz";
  modelSizeBytes?: number;
  author?: string;
  license?: string;
  createdAt: string;
  featured?: boolean;
}

const ICONS: IconItem[] = iconsData as IconItem[];

export function getAllIcons(): IconItem[] {
  return [...ICONS].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getFeaturedIcons(): IconItem[] {
  return getAllIcons().filter((icon) => Boolean(icon.featured));
}

export function getIconBySlug(slug: string): IconItem | undefined {
  return ICONS.find((icon) => icon.slug === slug);
}

export function getCategories(): Array<CategoryInfo & { count: number }> {
  return CATEGORY_LIST.map((cat) => ({
    ...cat,
    count: ICONS.filter((icon) => icon.category === cat.slug).length,
  }));
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  if (slug in CATEGORIES) {
    return CATEGORIES[slug as CategorySlug];
  }
  return undefined;
}

export function getIconsByCategory(category: string): IconItem[] {
  return getAllIcons().filter((icon) => icon.category === category);
}

export function getRelated(icon: IconItem, limit = 6): IconItem[] {
  return getAllIcons()
    .filter((item) => item.category === icon.category && item.slug !== icon.slug)
    .slice(0, limit);
}

export function getIconAltText(name: string): string {
  return `3D ${name.toLowerCase()} icon, clay style, transparent PNG`;
}
