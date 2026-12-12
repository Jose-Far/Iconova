import { z } from "zod";
import { computeSha256 } from "@/lib/storage/r2-storage";
import type { NormalizedAssetRecord, RawRepoAsset } from "@/lib/importers/types";
import type { LicenseEvaluation } from "@/lib/importers/license-policy";

const rawAssetSchema = z.object({
  adapterId: z.string().min(1),
  repoUrl: z.string().url(),
  originalFilePath: z.string().min(1),
  commitOrVersion: z.string().min(1),
  licenseIdentifier: z.string(),
  collectionSlug: z.string().min(1),
  collectionName: z.string().min(1),
  categorySlug: z.string().min(1),
  rawName: z.string().min(1),
  originalUrl: z.string().url(),
});

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function toDisplayName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function extractSvgDimensions(
  svgText: string,
): { width: number; height: number } | undefined {
  const viewBoxMatch = svgText.match(/viewBox=["']([^"']+)["']/i);
  if (viewBoxMatch) {
    const parts = viewBoxMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
      return {
        width: Math.max(1, Math.round(parts[2])),
        height: Math.max(1, Math.round(parts[3])),
      };
    }
  }
  const widthMatch = svgText.match(/\bwidth=["'](\d+(?:\.\d+)?)/i);
  const heightMatch = svgText.match(/\bheight=["'](\d+(?:\.\d+)?)/i);
  if (widthMatch && heightMatch) {
    return {
      width: Math.round(Number(widthMatch[1])),
      height: Math.round(Number(heightMatch[1])),
    };
  }
  return undefined;
}

export function normalizeImportedAsset(params: {
  raw: RawRepoAsset;
  license: LicenseEvaluation;
  storageKey: string;
  storageUrl: string;
  previewUrl: string;
  importedAt?: string;
}): NormalizedAssetRecord {
  rawAssetSchema.parse(params.raw);

  const slug = normalizeSlug(params.raw.rawName);
  const name = toDisplayName(slug || params.raw.rawName);
  const checksum = computeSha256(params.raw.payload);

  const dimensions =
    params.raw.dimensions ??
    (params.raw.format === "svg"
      ? extractSvgDimensions(params.raw.payload.toString("utf8"))
      : undefined);

  const tagSet = new Set<string>([
    ...slug.split("-").filter((part) => part.length > 1),
    ...(params.raw.tags ?? []).map((t) => t.toLowerCase()),
    params.raw.collectionSlug,
  ]);

  return {
    id: `${params.raw.dimension}:${params.raw.collectionSlug}:${slug}`,
    name,
    slug,
    description:
      params.raw.description ??
      `${name} (${params.raw.format.toUpperCase()}) from ${params.raw.collectionName}.`,
    category: params.raw.categorySlug,
    collection: params.raw.collectionSlug,
    collectionName: params.raw.collectionName,
    dimension: params.raw.dimension,
    style: params.raw.style,
    tags: Array.from(tagSet),
    dimensions,
    fileFormat: params.raw.format,
    availableFormats: [params.raw.format],
    fileSize: params.raw.payload.length,
    previewUrl: params.previewUrl,
    originalUrl: params.raw.originalUrl,
    storageUrl: params.storageUrl,
    storageKey: params.storageKey,
    sourceRepository: params.raw.repoUrl,
    originalFilePath: params.raw.originalFilePath,
    commitOrVersion: params.raw.commitOrVersion,
    license: params.license.spdxId,
    licenseUrl: params.raw.licenseUrl,
    attribution: params.license.attributionText,
    attributionRequired: params.license.attributionRequired,
    redistributionAllowed: params.raw.redistributionAllowed ?? true,
    checksum,
    importedAt: params.importedAt ?? new Date().toISOString(),
  };
}
