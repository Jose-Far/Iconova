import path from "node:path";
import type {
  ImporterAdapter,
  ImporterContext,
  RawRepoAsset,
} from "@/lib/importers/types";

interface UiIconsHubRecord {
  name?: string;
  set?: string;
  license?: string;
  sourceUrl?: string;
  svg?: string;
  tags?: string[];
}

export class UiIconsHubAdapter implements ImporterAdapter {
  readonly id = "ui-icons-hub";
  readonly repoUrl = "https://github.com/sitong-zhang/ui-icons-hub";
  readonly description =
    "Extracts permissively licensed sets from sitong-zhang/ui-icons-hub while preserving upstream collection notices.";

  async readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]> {
    const indexPath = path.posix.join(ctx.repoRoot, "index.json");
    if (!ctx.fs.exists(indexPath)) return [];

    const records = JSON.parse(ctx.fs.readText(indexPath)) as UiIconsHubRecord[];
    const results: RawRepoAsset[] = [];
    const maxItems = ctx.limit ?? Infinity;

    for (const item of records) {
      if (results.length >= maxItems) break;
      if (!item.name || !item.svg) continue;

      const setSlug = (item.set ?? "ui-icons-hub")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-");
      const licenseId = item.license ?? "Unknown";

      results.push({
        adapterId: this.id,
        repoUrl: this.repoUrl,
        originalFilePath: `data/${setSlug}/${item.name}.svg`,
        commitOrVersion: ctx.commitOrVersion,
        licenseIdentifier: licenseId,
        redistributionAllowed: true,
        attributionRequirements: `From ${item.set ?? "ui-icons-hub"} (${licenseId}) via ${this.repoUrl}`,
        collectionSlug: setSlug,
        collectionName: item.set ?? "ui-icons-hub",
        categorySlug: setSlug,
        style: "outline",
        dimension: "2d",
        rawName: item.name,
        tags: item.tags ?? [setSlug],
        format: "svg",
        payload: Buffer.from(item.svg, "utf8"),
        originalUrl: item.sourceUrl ?? this.repoUrl,
      });
    }

    return results;
  }
}
