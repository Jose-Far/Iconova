import { getServerEnv } from "@/lib/env";
import { getAllIcons } from "@/lib/icons";
import { get2DSets, getAll2DIcons } from "@/lib/icons-2d";
import { SupabaseAssetRepository } from "@/lib/repositories/supabase-asset-repository";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AssetSearchParams,
  CollectionRecord,
  PaginatedAssetsResult,
  UnifiedAsset,
} from "@/lib/types/assets";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export interface AssetRepository {
  search(params: AssetSearchParams): Promise<PaginatedAssetsResult>;
  listCollections(dimension?: "2d" | "3d" | "all"): Promise<CollectionRecord[]>;
  getCounts(): Promise<{ total2D: number; total3D: number }>;
}

function buildUnifiedCatalog(): {
  assets: UnifiedAsset[];
  collections: CollectionRecord[];
} {
  const icons3D = getAllIcons();
  const icons2D = getAll2DIcons();
  const sets2D = get2DSets();
  const setLookup = new Map(sets2D.map((s) => [s.id, s]));

  const unified3D: UnifiedAsset[] = icons3D.map((icon, idx) => {
    const hasModel = Boolean(icon.modelUrl && icon.modelFormat);
    const formats: UnifiedAsset["availableFormats"] = hasModel
      ? ["png", "webp", icon.modelFormat!]
      : ["png", "webp"];
    const files: UnifiedAsset["files"] = [
      {
        format: "png",
        url: icon.png,
        mimeType: "image/png",
        width: 2000,
        height: 2000,
        isPrimary: true,
      },
      {
        format: "webp",
        url: icon.preview,
        mimeType: "image/webp",
        width: 500,
        height: 500,
      },
      ...(hasModel && icon.modelUrl && icon.modelFormat
        ? [
            {
              format: icon.modelFormat,
              url: icon.modelUrl,
              mimeType:
                icon.modelFormat === "glb"
                  ? "model/gltf-binary"
                  : "application/octet-stream",
              fileSizeBytes: icon.modelSizeBytes,
            },
          ]
        : []),
    ];

    return {
      id: `3d:${icon.slug}`,
      slug: icon.slug,
      name: icon.name,
      altNames: [icon.slug.replace(/-/g, " ")],
      description: icon.description,
      dimension: "3d",
      style: "clay",
      collectionSlug: "claydrop-3d",
      collectionName: `${SITE_NAME} 3D Clay`,
      categorySlug: icon.category,
      tags: icon.tags,
      availableFormats: formats,
      previewUrl: icon.preview,
      downloadUrl: icon.png,
      files,
      license: icon.license ?? "Attribution Required",
      attributionRequired: true,
      sourceUrl: SITE_URL,
      figmaUrl: icon.figmaUrl,
      dimensions: { width: 2000, height: 2000 },
      featured: icon.featured,
      popularityScore: icon.featured ? 100 - idx : 50 - idx,
      createdAt: icon.createdAt,
    };
  });

  const unified2D: UnifiedAsset[] = icons2D.map((icon) => {
    const setMeta = setLookup.get(icon.set);
    return {
      id: `2d:${icon.slug}`,
      slug: icon.slug,
      name: icon.name,
      altNames: [icon.slug.replace(/-/g, " ")],
      description: `${icon.name} open-source 2D vector icon from ${setMeta?.name ?? icon.set}.`,
      dimension: "2d",
      style: "outline",
      collectionSlug: icon.set,
      collectionName: setMeta?.name ?? icon.set,
      categorySlug: icon.set,
      tags: icon.tags,
      availableFormats: ["svg", "png"],
      previewUrl: icon.svgPath,
      downloadUrl: icon.svgPath,
      files: [
        {
          format: "svg",
          url: icon.svgPath,
          mimeType: "image/svg+xml",
          isPrimary: true,
        },
      ],
      license: icon.license,
      attributionRequired: setMeta?.attributionRequired ?? false,
      sourceUrl: icon.sourceUrl,
      popularityScore: 40,
      createdAt: "2026-12-01",
    };
  });

  const collections: CollectionRecord[] = [
    {
      id: "claydrop-3d",
      slug: "claydrop-3d",
      name: `${SITE_NAME} 3D Clay`,
      description: "Handcrafted 2000×2000 transparent 3D clay icons.",
      dimension: "3d",
      license: "Attribution Required",
      attributionRequired: true,
      sourceUrl: SITE_URL,
      count: unified3D.length,
    },
    ...sets2D.map((set) => ({
      id: set.id,
      slug: set.id,
      name: set.name,
      description: `Permissively licensed 2D SVG icons (${set.license}).`,
      dimension: "2d" as const,
      license: set.license,
      attributionRequired: set.attributionRequired,
      sourceRepo: set.sourceRepo,
      sourceUrl: set.sourceUrl,
      count: set.count,
    })),
  ];

  return {
    assets: [...unified3D, ...unified2D],
    collections,
  };
}

let cachedCatalog: ReturnType<typeof buildUnifiedCatalog> | null = null;

function getCatalog() {
  if (!cachedCatalog) {
    cachedCatalog = buildUnifiedCatalog();
  }
  return cachedCatalog;
}

function scoreMatch(asset: UnifiedAsset, qLower: string, tokens: string[]): number {
  const nameLower = asset.name.toLowerCase();
  const slugLower = asset.slug.toLowerCase();
  if (slugLower === qLower || nameLower === qLower) return 100;
  if (nameLower.startsWith(qLower) || slugLower.startsWith(qLower)) return 80;
  if (nameLower.includes(qLower) || slugLower.includes(qLower)) return 60;

  let score = 0;
  for (const token of tokens) {
    if (nameLower.includes(token)) score += 20;
    else if (asset.tags.some((t) => t.toLowerCase().includes(token))) score += 12;
    else if (asset.collectionName.toLowerCase().includes(token)) score += 8;
    else if (asset.description.toLowerCase().includes(token)) score += 4;
  }
  return score;
}

/**
 * Phase 1 local JSON implementation of AssetRepository.
 * In Phase 2, swap with SupabaseAssetRepository (PostgreSQL FTS + GIN indexes)
 * without changing API routes or UI components.
 */
export class LocalAssetRepository implements AssetRepository {
  async search(params: AssetSearchParams): Promise<PaginatedAssetsResult> {
    const { assets, collections } = getCatalog();
    const dimension = params.dimension ?? "all";
    const collection = params.collection?.trim() || "all";
    const category = params.category?.trim() || "all";
    const format = params.format ?? "all";
    const style = params.style ?? "all";
    const sort = params.sort ?? "relevance";
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 48));
    const qRaw = (params.q ?? "").trim().toLowerCase();
    const tokens = qRaw.split(/\s+/).filter(Boolean);

    const filtered: Array<{ asset: UnifiedAsset; score: number }> = [];

    for (const asset of assets) {
      if (dimension !== "all" && asset.dimension !== dimension) continue;
      if (collection !== "all" && asset.collectionSlug !== collection) continue;
      if (category !== "all" && asset.categorySlug !== category) continue;
      if (format !== "all" && !asset.availableFormats.includes(format)) continue;
      if (style !== "all" && asset.style !== style) continue;

      if (qRaw) {
        const score = scoreMatch(asset, qRaw, tokens);
        if (score === 0) continue;
        filtered.push({ asset, score });
      } else {
        filtered.push({ asset, score: asset.popularityScore });
      }
    }

    filtered.sort((a, b) => {
      if (sort === "az") {
        return a.asset.name.localeCompare(b.asset.name);
      }
      if (sort === "newest") {
        return (
          new Date(b.asset.createdAt).getTime() - new Date(a.asset.createdAt).getTime()
        );
      }
      if (sort === "popular") {
        return b.asset.popularityScore - a.asset.popularityScore;
      }
      if (b.score !== a.score) return b.score - a.score;
      return a.asset.name.localeCompare(b.asset.name);
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = filtered.slice(start, start + limit).map((entry) => entry.asset);

    const suggestions = qRaw
      ? Array.from(new Set(filtered.slice(0, 8).map((entry) => entry.asset.name)))
      : ["Arrow", "Rocket", "Shield", "User", "Search", "Wallet"];

    return {
      items,
      total,
      page: safePage,
      limit,
      totalPages,
      hasMore: safePage < totalPages,
      facets: {
        collections:
          dimension === "all"
            ? collections
            : collections.filter((c) => c.dimension === dimension),
        formats: ["svg", "png", "webp"],
      },
      suggestions,
    };
  }

  async listCollections(
    dimension: "2d" | "3d" | "all" = "all",
  ): Promise<CollectionRecord[]> {
    const { collections } = getCatalog();
    if (dimension === "all") return collections;
    return collections.filter((c) => c.dimension === dimension);
  }

  async getCounts(): Promise<{ total2D: number; total3D: number }> {
    return {
      total2D: getAll2DIcons().length,
      total3D: getAllIcons().length,
    };
  }
}

export function createAssetRepository(): AssetRepository {
  try {
    const env = getServerEnv();
    if (env.ASSET_BACKEND === "supabase" && isSupabaseConfigured()) {
      return new SupabaseAssetRepository();
    }
  } catch {
    // Fallback to LocalAssetRepository if server env is unavailable.
  }
  return new LocalAssetRepository();
}

export const assetRepository: AssetRepository = createAssetRepository();
