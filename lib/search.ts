import Fuse, { type IFuseOptions } from "fuse.js";
import type { IconItem } from "./icons";
import type { Icon2DItem } from "./icons-2d";

export const FUSE_OPTIONS: IFuseOptions<IconItem> = {
  keys: [
    { name: "name", weight: 0.45 },
    { name: "tags", weight: 0.35 },
    { name: "category", weight: 0.15 },
    { name: "description", weight: 0.05 },
  ],
  threshold: 0.28,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

export function createIconSearch(icons: IconItem[]): Fuse<IconItem> {
  return new Fuse(icons, FUSE_OPTIONS);
}

export function searchIcons(
  fuse: Fuse<IconItem>,
  allIcons: IconItem[],
  query: string,
): IconItem[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return allIcons;
  }
  return fuse.search(trimmed).map((result) => result.item);
}

export const FUSE_2D_OPTIONS: IFuseOptions<Icon2DItem> = {
  keys: [
    { name: "name", weight: 0.45 },
    { name: "tags", weight: 0.35 },
    { name: "set", weight: 0.15 },
    { name: "slug", weight: 0.05 },
  ],
  threshold: 0.28,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

export function createIcon2DSearch(icons: Icon2DItem[]): Fuse<Icon2DItem> {
  return new Fuse(icons, FUSE_2D_OPTIONS);
}

export function search2DIcons(
  fuse: Fuse<Icon2DItem>,
  allIcons: Icon2DItem[],
  query: string,
): Icon2DItem[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return allIcons;
  }
  return fuse.search(trimmed).map((result) => result.item);
}
