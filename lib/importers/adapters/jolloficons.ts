import path from "node:path";
import type { SupportedR2Format } from "@/lib/storage/r2-storage";
import type {
  ImporterAdapter,
  ImporterContext,
  RawRepoAsset,
} from "@/lib/importers/types";

const FORMAT_MAP: Record<string, SupportedR2Format> = {
  ".svg": "svg",
  ".png": "png",
  ".webp": "webp",
};

function readRepoLicense(ctx: ImporterContext): string {
  const licPath = path.posix.join(ctx.repoRoot, "LICENSE");
  if (!ctx.fs.exists(licPath)) return "Unknown";
  const content = ctx.fs.readText(licPath);
  if (/MIT License/i.test(content)) return "MIT";
  if (/Apache License/i.test(content)) return "Apache-2.0";
  if (/CC BY 4\.0/i.test(content)) return "CC-BY-4.0";
  return "Unknown";
}

export class JolloficonsAdapter implements ImporterAdapter {
  readonly id = "jolloficons";
  readonly repoUrl = "https://github.com/gbmillz/jolloficons";
  readonly description =
    "Imports icon assets from gbmillz/jolloficons with provenance & license checking.";

  async readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]> {
    const licenseId = readRepoLicense(ctx);
    const maxItems = ctx.limit ?? Infinity;
    const results: RawRepoAsset[] = [];

    for (const file of ctx.fs.listFiles(ctx.repoRoot)) {
      if (results.length >= maxItems) break;
      const ext = path.posix.extname(file).toLowerCase();
      const format = FORMAT_MAP[ext];
      if (!format) continue;

      const rel = file.startsWith(`${ctx.repoRoot}/`)
        ? file.slice(ctx.repoRoot.length + 1)
        : file;
      const rawName = path.posix.basename(rel, ext);

      results.push({
        adapterId: this.id,
        repoUrl: this.repoUrl,
        originalFilePath: rel,
        commitOrVersion: ctx.commitOrVersion,
        licenseIdentifier: licenseId,
        redistributionAllowed: true,
        collectionSlug: "jolloficons",
        collectionName: "Jolloficons",
        categorySlug: "ui-icons",
        style: "flat",
        dimension: format === "svg" ? "2d" : "3d",
        rawName,
        tags: ["jolloficons"],
        format,
        payload: ctx.fs.readBuffer(file),
        originalUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/${rel}`,
      });
    }

    return results;
  }
}
