import type { SupportedR2Format } from "@/lib/storage/r2-storage";
import type { AssetDimension, AssetFormat, AssetStyle } from "@/lib/types/assets";

export interface RawRepoAsset {
  adapterId: string;
  repoUrl: string;
  originalFilePath: string;
  commitOrVersion: string;
  licenseIdentifier: string;
  licenseUrl?: string;
  attributionRequirements?: string;
  redistributionAllowed?: boolean;
  collectionSlug: string;
  collectionName: string;
  categorySlug: string;
  style: AssetStyle;
  dimension: AssetDimension;
  rawName: string;
  description?: string;
  tags?: string[];
  format: SupportedR2Format;
  payload: Buffer;
  previewPayload?: Buffer;
  previewFormat?: "webp" | "png";
  dimensions?: { width: number; height: number };
  originalUrl: string;
}

export interface NormalizedAssetRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  collection: string;
  collectionName: string;
  dimension: AssetDimension;
  style: AssetStyle;
  tags: string[];
  dimensions?: { width: number; height: number };
  fileFormat: SupportedR2Format;
  availableFormats: AssetFormat[];
  fileSize: number;
  previewUrl: string;
  originalUrl: string;
  storageUrl: string;
  storageKey: string;
  sourceRepository: string;
  originalFilePath: string;
  commitOrVersion: string;
  license: string;
  licenseUrl?: string;
  attribution: string;
  attributionRequired: boolean;
  redistributionAllowed: boolean;
  checksum: string;
  importedAt: string;
}

export interface QuarantinedAssetRecord {
  adapter: string;
  sourceRepo: string;
  originalFilePath: string;
  commitOrVersion: string;
  licenseIdentifier: string;
  licenseUrl?: string;
  reason: string;
  checksum: string;
  rawMetadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdapterFileSystem {
  exists(filePath: string): boolean;
  readText(filePath: string): string;
  readBuffer(filePath: string): Buffer;
  listFiles(dirPath: string): string[];
}

export interface ImporterContext {
  repoRoot: string;
  commitOrVersion: string;
  fs: AdapterFileSystem;
  limit?: number;
}

export interface ImporterAdapter {
  readonly id: string;
  readonly repoUrl: string;
  readonly description: string;
  readAssets(ctx: ImporterContext): Promise<RawRepoAsset[]>;
}
