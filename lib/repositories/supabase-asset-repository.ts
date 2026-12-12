import { resolveCdnUrl } from "@/lib/env";
import type { AssetRepository } from "@/lib/repositories/asset-repository";
import { createSupabaseAnonClient } from "@/lib/supabase/client";
import type {
  AssetDimension,
  AssetFormat,
  AssetSearchParams,
  AssetStyle,
  CollectionRecord,
  PaginatedAssetsResult,
  UnifiedAsset,
} from "@/lib/types/assets";

export interface SupabaseSearchRow {
  id: string;
  slug: string;
  name: string;
  alt_names: string[] | null;
  description: string | null;
  dimension: AssetDimension;
  style: AssetStyle;
  collection_slug: string;
  collection_name: string;
  category_slug: string;
  available_formats: AssetFormat[];
  preview_url: string;
  download_url: string;
  figma_url: string | null;
  width: number | null;
  height: number | null;
  file_size_bytes: number | null;
  license_spdx: string;
  attribution_required: boolean;
  source_repo: string | null;
  original_file_path: string | null;
  commit_or_version: string | null;
  original_url: string | null;
  content_hash: string | null;
  is_featured: boolean;
  popularity_score: number;
  created_at: string;
  rank_score?: number;
  total_count: number;
}

export interface SupabaseCollectionRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  dimension: AssetDimension;
  source_repo: string | null;
  source_url: string | null;
  icon_count: number;
  licenses: { spdx_id: string; attribution_required: boolean } | null;
}

/**
 * Minimal client contract so SupabaseAssetRepository can run seamlessly against
 * either the real @supabase/supabase-js client or an in-memory mock in unit tests.
 */
export interface SupabaseDataDriver {
  searchAssetsRpc(params: {
    p_query: string | null;
    p_dimension: string;
    p_collection: string;
    p_category: string;
    p_format: string;
    p_style: string;
    p_sort: string;
    p_limit: number;
    p_offset: number;
    p_cursor_id: string | null;
    p_cursor_created_at: string | null;
  }): Promise<{ data: SupabaseSearchRow[] | null; error: { message: string } | null }>;
  fetchCollections(dimension: "2d" | "3d" | "all"): Promise<SupabaseCollectionRow[]>;
  fetchCounts(): Promise<{ total2D: number; total3D: number }>;
}

function decodeCursor(cursor?: string): { id: string; createdAt: string } | null {
  if (!cursor) return null;
  try {
    const decoded = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as { id?: string; createdAt?: string };
    if (typeof parsed.id === "string" && typeof parsed.createdAt === "string") {
      return { id: parsed.id, createdAt: parsed.createdAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function encodeCursor(id: string, createdAt: string): string {
  return Buffer.from(JSON.stringify({ id, createdAt }), "utf8").toString("base64url");
}

function mapRowToUnifiedAsset(row: SupabaseSearchRow): UnifiedAsset {
  const previewUrl = resolveCdnUrl(row.preview_url);
  const downloadUrl = resolveCdnUrl(row.download_url);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    altNames: row.alt_names ?? [],
    description: row.description ?? `${row.name} icon from ${row.collection_name}.`,
    dimension: row.dimension,
    style: row.style,
    collectionSlug: row.collection_slug,
    collectionName: row.collection_name,
    categorySlug: row.category_slug,
    tags: row.alt_names ?? [],
    availableFormats: row.available_formats,
    previewUrl,
    downloadUrl,
    files: row.available_formats.map((fmt, index) => ({
      format: fmt,
      url: index === 0 ? downloadUrl : previewUrl,
      mimeType:
        fmt === "svg"
          ? "image/svg+xml"
          : fmt === "png"
            ? "image/png"
            : fmt === "webp"
              ? "image/webp"
              : fmt === "glb"
                ? "model/gltf-binary"
                : "application/octet-stream",
      fileSizeBytes: row.file_size_bytes ?? undefined,
      width: row.width ?? undefined,
      height: row.height ?? undefined,
      isPrimary: index === 0,
    })),
    license: row.license_spdx,
    attributionRequired: row.attribution_required,
    sourceUrl: row.original_url ?? undefined,
    figmaUrl: row.figma_url ?? undefined,
    dimensions:
      row.width && row.height ? { width: row.width, height: row.height } : undefined,
    featured: row.is_featured,
    popularityScore: row.popularity_score,
    createdAt: row.created_at,
    sourceRepo: row.source_repo ?? undefined,
    originalFilePath: row.original_file_path ?? undefined,
    commitOrVersion: row.commit_or_version ?? undefined,
    originalUrl: row.original_url ?? undefined,
    checksum: row.content_hash ?? undefined,
  };
}

class LiveSupabaseDriver implements SupabaseDataDriver {
  async searchAssetsRpc(params: {
    p_query: string | null;
    p_dimension: string;
    p_collection: string;
    p_category: string;
    p_format: string;
    p_style: string;
    p_sort: string;
    p_limit: number;
    p_offset: number;
    p_cursor_id: string | null;
    p_cursor_created_at: string | null;
  }) {
    const client = createSupabaseAnonClient();
    const { data, error } = await client.rpc("search_assets", params);
    return {
      data: (data as SupabaseSearchRow[] | null) ?? null,
      error: error ? { message: error.message } : null,
    };
  }

  async fetchCollections(
    dimension: "2d" | "3d" | "all",
  ): Promise<SupabaseCollectionRow[]> {
    const client = createSupabaseAnonClient();
    let query = client
      .from("collections")
      .select(
        "id, slug, name, description, dimension, source_repo, source_url, icon_count, licenses(spdx_id, attribution_required)",
      )
      .eq("is_published", true)
      .order("icon_count", { ascending: false });

    if (dimension !== "all") {
      query = query.eq("dimension", dimension);
    }
    const { data, error } = await query;
    if (error) {
      throw new Error(`Supabase fetchCollections failed: ${error.message}`);
    }
    return (data as unknown as SupabaseCollectionRow[]) ?? [];
  }

  async fetchCounts(): Promise<{ total2D: number; total3D: number }> {
    const client = createSupabaseAnonClient();
    const [{ count: count2D, error: err2D }, { count: count3D, error: err3D }] =
      await Promise.all([
        client
          .from("icons")
          .select("*", { count: "exact", head: true })
          .eq("is_published", true)
          .eq("dimension", "2d"),
        client
          .from("icons")
          .select("*", { count: "exact", head: true })
          .eq("is_published", true)
          .eq("dimension", "3d"),
      ]);

    if (err2D || err3D) {
      throw new Error(`Supabase fetchCounts failed: ${err2D?.message ?? err3D?.message}`);
    }
    return {
      total2D: count2D ?? 0,
      total3D: count3D ?? 0,
    };
  }
}

export class SupabaseAssetRepository implements AssetRepository {
  private readonly driver: SupabaseDataDriver;

  constructor(driver?: SupabaseDataDriver) {
    this.driver = driver ?? new LiveSupabaseDriver();
  }

  async search(params: AssetSearchParams): Promise<PaginatedAssetsResult> {
    const dimension = params.dimension ?? "all";
    const collection = params.collection?.trim() || "all";
    const category = params.category?.trim() || "all";
    const format = params.format ?? "all";
    const style = params.style ?? "all";
    const sort = params.sort ?? "relevance";
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(100, Math.max(1, params.limit ?? 48));
    const cursor = decodeCursor(params.cursor);
    const offset = cursor ? 0 : (page - 1) * limit;

    const [{ data, error }, collections] = await Promise.all([
      this.driver.searchAssetsRpc({
        p_query: params.q?.trim() || null,
        p_dimension: dimension,
        p_collection: collection,
        p_category: category,
        p_format: format,
        p_style: style,
        p_sort: sort,
        p_limit: limit,
        p_offset: offset,
        p_cursor_id: cursor?.id ?? null,
        p_cursor_created_at: cursor?.createdAt ?? null,
      }),
      this.listCollections(dimension),
    ]);

    if (error) {
      throw new Error(`Supabase search failed: ${error.message}`);
    }

    const rows = data ?? [];
    const items = rows.map(mapRowToUnifiedAsset);
    const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const hasMore = cursor
      ? items.length === limit && total > items.length
      : page < totalPages;
    const lastRow = rows.at(-1);
    const nextCursor =
      hasMore && lastRow ? encodeCursor(lastRow.id, lastRow.created_at) : null;

    const suggestions = params.q?.trim()
      ? Array.from(new Set(items.slice(0, 8).map((item) => item.name)))
      : ["Arrow", "Rocket", "Shield", "User", "Search", "Wallet"];

    return {
      items,
      total,
      page,
      limit,
      totalPages,
      hasMore,
      nextCursor,
      facets: {
        collections,
        formats: ["svg", "png", "webp", "glb", "gltf"],
      },
      suggestions,
    };
  }

  async listCollections(
    dimension: "2d" | "3d" | "all" = "all",
  ): Promise<CollectionRecord[]> {
    const rows = await this.driver.fetchCollections(dimension);
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description ?? "",
      dimension: row.dimension,
      license: row.licenses?.spdx_id ?? "Unknown",
      attributionRequired: row.licenses?.attribution_required ?? false,
      sourceRepo: row.source_repo ?? undefined,
      sourceUrl: row.source_url ?? undefined,
      count: row.icon_count,
    }));
  }

  async getCounts(): Promise<{ total2D: number; total3D: number }> {
    return this.driver.fetchCounts();
  }
}
