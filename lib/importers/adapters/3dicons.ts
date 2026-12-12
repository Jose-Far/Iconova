import path from "node:path";
import type { SupportedR2Format } from "@/lib/storage/r2-storage";
import type {
  ImporterAdapter,
  ImporterContext,
  RawRepoAsset,
} from "@/lib/importers/types";

const FORMAT_MAP: Record<string, SupportedR2Format> = {
  ".png": "png",
  ".webp": "webp",
  ".glb": "glb",
  ".gltf": "gltf",
  ".fbx": "fbx",
  ".obj": "obj",
};

function readRepoLicense(ctx: ImporterContext, fallback: string): string {
  const licPath = path.posix.join(ctx.repoRoot, "LICENSE");
  if (!ctx.fs.exists(licPath)) return fallback;
  const content = ctx.fs.readText(licPath);
  if (/CC0|Creative Commons Zero/i.test(content)) return "CC0-1.0";
  if (/MIT License/i.test(content)) return "MIT";
  if (/Apache License/i.test(content)) return "Apache-2.0";
  return fallback;
}

export class ThreeDIconsAdapter implements ImporterAdapter {
  readonly id = "3dicons";
  readonly repoUrl = "https://github.com/realvjy/3dicons";
  readonly description =
    "Imports open-source 3D clay PNG/WebP/GLB/FBX assets from realvjy/3dicons (CC0-1.0).";

  async readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]> {
    const licenseId = readRepoLicense(ctx, "CC0-1.0");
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
        licenseUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/LICENSE`,
        redistributionAllowed: true,
        collectionSlug: "3dicons",
        collectionName: "3dicons",
        categorySlug: "clay",
        style: "clay",
        dimension: "3d",
        rawName,
        tags: ["3d", "clay", "3dicons"],
        format,
        payload: ctx.fs.readBuffer(file),
        originalUrl: `${this.repoUrl}/blob/${ctx.commitOrVersion}/${rel}`,
      });
    }

    return results;
  }
}
