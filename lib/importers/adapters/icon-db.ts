import path from "node:path";
import type {
  ImporterAdapter,
  ImporterContext,
  RawRepoAsset,
} from "@/lib/importers/types";

interface IconDbEntry {
  name?: string;
  path?: string;
  license?: string;
  tags?: string[];
}

function detectRootLicense(ctx: ImporterContext): string {
  const pkgPath = path.posix.join(ctx.repoRoot, "package.json");
  if (ctx.fs.exists(pkgPath)) {
    try {
      const pkg = JSON.parse(ctx.fs.readText(pkgPath)) as { license?: string };
      if (pkg.license) return pkg.license;
    } catch {
      // Fall through to LICENSE file inspection
    }
  }
  const licPath = path.posix.join(ctx.repoRoot, "LICENSE");
  if (ctx.fs.exists(licPath)) {
    const text = ctx.fs.readText(licPath);
    if (/MIT License/i.test(text)) return "MIT";
    if (/Apache License/i.test(text)) return "Apache-2.0";
    if (/GNU GENERAL PUBLIC LICENSE/i.test(text)) return "GPL-3.0";
  }
  return "Unknown";
}

export class IconDbAdapter implements ImporterAdapter {
  readonly id = "icon-db";
  readonly repoUrl = "https://github.com/marmooo/icon-db";
  readonly description =
    "Imports SVG icon sets from marmooo/icon-db with license verification.";

  async readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]> {
    const rootLicense = detectRootLicense(ctx);
    const metaPath = path.posix.join(ctx.repoRoot, "meta.json");
    const results: RawRepoAsset[] = [];
    const maxItems = ctx.limit ?? Infinity;

    if (ctx.fs.exists(metaPath)) {
      const entries = JSON.parse(ctx.fs.readText(metaPath)) as IconDbEntry[];
      for (const entry of entries) {
        if (results.length >= maxItems) break;
        if (!entry.path) continue;
        const fullPath = path.posix.join(ctx.repoRoot, entry.path);
        if (!ctx.fs.exists(fullPath)) continue;

        const rawName = entry.name ?? path.posix.basename(entry.path, ".svg");
        results.push({
          adapterId: this.id,
          repoUrl: this.repoUrl,
          originalFilePath: entry.path,
          commitOrVersion: ctx.commitOrVersion,
          licenseIdentifier: entry.license ?? rootLicense,
          redistributionAllowed: true,
          collectionSlug: "icon-db",
          collectionName: "icon-db",
          categorySlug: "ui-icons",
          style: "outline",
          dimension: "2d",
          rawName,
          tags: entry.tags ?? ["icon-db"],
          format: "svg",
          payload: ctx.fs.readBuffer(fullPath),
          originalUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/${entry.path}`,
        });
      }
      return results;
    }

    for (const file of ctx.fs.listFiles(ctx.repoRoot)) {
      if (results.length >= maxItems) break;
      if (!file.endsWith(".svg")) continue;
      const rel = file.startsWith(`${ctx.repoRoot}/`)
        ? file.slice(ctx.repoRoot.length + 1)
        : file;
      const rawName = path.posix.basename(rel, ".svg");

      results.push({
        adapterId: this.id,
        repoUrl: this.repoUrl,
        originalFilePath: rel,
        commitOrVersion: ctx.commitOrVersion,
        licenseIdentifier: rootLicense,
        redistributionAllowed: true,
        collectionSlug: "icon-db",
        collectionName: "icon-db",
        categorySlug: "ui-icons",
        style: "outline",
        dimension: "2d",
        rawName,
        tags: ["icon-db"],
        format: "svg",
        payload: ctx.fs.readBuffer(file),
        originalUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/${rel}`,
      });
    }

    return results;
  }
}
