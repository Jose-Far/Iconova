export type AssetDimension = "2d" | "3d";

export type Asset2DFormat = "svg" | "png" | "webp" | "jpg" | "gif" | "lottie";
export type Asset3DFormat = "glb" | "gltf" | "obj" | "fbx" | "stl" | "usdz" | "blend";
export type AssetFormat = Asset2DFormat | Asset3DFormat;

export type AssetStyle =
  | "clay"
  | "glassmorphism"
  | "neumorphic"
  | "isometric"
  | "voxel"
  | "3d-emoji"
  | "animated-3d"
  | "gradient"
  | "outline"
  | "filled"
  | "duotone"
  | "flat"
  | "illustration";

export interface LicenseRecord {
  id: string;
  spdxId: string;
  name: string;
  url?: string;
  attributionRequired: boolean;
  commercialAllowed: boolean;
  redistributionAllowed: boolean;
}

export interface CollectionRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  dimension: AssetDimension;
  license: string;
  attributionRequired: boolean;
  sourceRepo?: string;
  sourceUrl?: string;
  count: number;
}

export interface AssetFileRecord {
  format: AssetFormat;
  url: string;
  mimeType: string;
  fileSizeBytes?: number;
  width?: number;
  height?: number;
  isPrimary?: boolean;
}

export interface UnifiedAsset {
  id: string;
  slug: string;
  name: string;
  altNames: string[];
  description: string;
  dimension: AssetDimension;
  style: AssetStyle;
  collectionSlug: string;
  collectionName: string;
  categorySlug: string;
  tags: string[];
  availableFormats: AssetFormat[];
  previewUrl: string;
  downloadUrl: string;
  files: AssetFileRecord[];
  license: string;
  attributionRequired: boolean;
  sourceUrl?: string;
  figmaUrl?: string;
  dimensions?: { width: number; height: number };
  featured?: boolean;
  popularityScore: number;
  createdAt: string;
  sourceRepo?: string;
  originalFilePath?: string;
  commitOrVersion?: string;
  originalUrl?: string;
  checksum?: string;
  redistributionAllowed?: boolean;
  attributionText?: string;
}

export type AssetSortOption = "relevance" | "newest" | "az" | "popular";

export interface AssetSearchParams {
  q?: string;
  dimension?: AssetDimension | "all";
  category?: string;
  collection?: string;
  format?: AssetFormat | "all";
  style?: AssetStyle | "all";
  sort?: AssetSortOption;
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedAssetsResult {
  items: UnifiedAsset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
  nextCursor?: string | null;
  facets: {
    collections: CollectionRecord[];
    formats: AssetFormat[];
  };
  suggestions: string[];
}
