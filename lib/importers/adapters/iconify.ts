import path from "node:path";
import type {
  ImporterAdapter,
  ImporterContext,
  RawRepoAsset,
} from "@/lib/importers/types";

interface IconifyCollectionMeta {
  name?: string;
  license?: { title?: string; spdx?: string; url?: string };
  author?: { name?: string; url?: string };
}

interface IconifyJsonFile {
  prefix: string;
  width?: number;
  height?: number;
  icons: Record<
    string,
    {
      body: string;
      width?: number;
      height?: number;
      left?: number;
      top?: number;
      hidden?: boolean;
    }
  >;
}

export class IconifyAdapter implements ImporterAdapter {
  readonly id = "iconify";
  readonly repoUrl = "https://github.com/iconify/icon-sets";
  readonly description =
    "Extracts SVG collections from Iconify JSON icon-sets with per-set license tracking.";

  async readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]> {
    const collectionsPath = path.posix.join(ctx.repoRoot, "collections.json");
    if (!ctx.fs.exists(collectionsPath)) return [];

    const collections = JSON.parse(ctx.fs.readText(collectionsPath)) as Record<
      string,
      IconifyCollectionMeta
    >;

    const results: RawRepoAsset[] = [];
    const maxItems = ctx.limit ?? Infinity;

    for (const [prefix, meta] of Object.entries(collections)) {
      if (results.length >= maxItems) break;
      const jsonPath = path.posix.join(ctx.repoRoot, "json", `${prefix}.json`);
      if (!ctx.fs.exists(jsonPath)) continue;

      const parsed = JSON.parse(ctx.fs.readText(jsonPath)) as IconifyJsonFile;
      const licenseId = meta.license?.spdx ?? meta.license?.title ?? "Unknown";
      const collectionName = meta.name ?? prefix;

      for (const [iconKey, iconData] of Object.entries(parsed.icons)) {
        if (results.length >= maxItems) break;
        if (iconData.hidden) continue;

        const w = iconData.width ?? parsed.width ?? 24;
        const h = iconData.height ?? parsed.height ?? 24;
        const left = iconData.left ?? 0;
        const top = iconData.top ?? 0;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${w} ${h}" width="${w}" height="${h}">${iconData.body}</svg>`;

        results.push({
          adapterId: this.id,
          repoUrl: this.repoUrl,
          originalFilePath: `json/${prefix}.json#${iconKey}`,
          commitOrVersion: ctx.commitOrVersion,
          licenseIdentifier: licenseId,
          licenseUrl: meta.license?.url,
          attributionRequirements: meta.author?.name
            ? `${collectionName} by ${meta.author.name} (${licenseId})`
            : undefined,
          redistributionAllowed: true,
          collectionSlug: prefix,
          collectionName,
          categorySlug: prefix,
          style: "outline",
          dimension: "2d",
          rawName: iconKey,
          tags: [prefix, iconKey],
          format: "svg",
          payload: Buffer.from(svg, "utf8"),
          dimensions: { width: w, height: h },
          originalUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/json/${prefix}.json`,
        });
      }
    }

    return results;
  }
}
