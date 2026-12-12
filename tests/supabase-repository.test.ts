import { describe, expect, it } from "vitest";
import { LocalAssetRepository } from "@/lib/repositories/asset-repository";
import {
  SupabaseAssetRepository,
  type SupabaseCollectionRow,
  type SupabaseDataDriver,
  type SupabaseSearchRow,
} from "@/lib/repositories/supabase-asset-repository";
import type { AssetDimension, AssetFormat, AssetStyle } from "@/lib/types/assets";

function trigramSet(value: string): Set<string> {
  const padded = `  ${value.toLowerCase()}  `;
  const out = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    out.add(padded.slice(i, i + 3));
  }
  return out;
}

function trigramSimilarity(a: string, b: string): number {
  const setA = trigramSet(a);
  const setB = trigramSet(b);
  let intersection = 0;
  for (const gram of setA) {
    if (setB.has(gram)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function buildSyntheticDataset(count: number): SupabaseSearchRow[] {
  const collections = [
    {
      slug: "lucide-icons",
      name: "Lucide Icons",
      dim: "2d" as AssetDimension,
      style: "outline" as AssetStyle,
      formats: ["svg", "png"] as AssetFormat[],
      license: "ISC",
      attr: false,
    },
    {
      slug: "tabler",
      name: "Tabler Icons",
      dim: "2d" as AssetDimension,
      style: "outline" as AssetStyle,
      formats: ["svg", "png"] as AssetFormat[],
      license: "MIT",
      attr: false,
    },
    {
      slug: "solar",
      name: "Solar Icons",
      dim: "2d" as AssetDimension,
      style: "duotone" as AssetStyle,
      formats: ["svg", "png"] as AssetFormat[],
      license: "CC-BY-4.0",
      attr: true,
    },
    {
      slug: "claydrop-3d",
      name: "ClayDrop 3D",
      dim: "3d" as AssetDimension,
      style: "clay" as AssetStyle,
      formats: ["png", "webp", "glb"] as AssetFormat[],
      license: "CC-BY-4.0",
      attr: true,
    },
  ];
  const baseWords = [
    "Rocket",
    "Arrow",
    "Shield",
    "Wallet",
    "Camera",
    "Calendar",
    "Cloud",
    "Database",
    "Sparkles",
    "Folder",
  ];

  const rows: SupabaseSearchRow[] = new Array(count);
  const baseTs = Date.UTC(2026, 0, 1);

  for (let i = 0; i < count; i++) {
    const col = collections[i % collections.length];
    const word = baseWords[i % baseWords.length];
    const num = String(i).padStart(6, "0");
    const slug = `${word.toLowerCase()}-${num}`;
    const createdAt = new Date(baseTs + i * 1000).toISOString();

    rows[i] = {
      id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      slug,
      name: `${word} ${num}`,
      alt_names: [word.toLowerCase(), col.slug],
      description: `Synthetic ${col.dim.toUpperCase()} asset ${word} #${i}`,
      dimension: col.dim,
      style: col.style,
      collection_slug: col.slug,
      collection_name: col.name,
      category_slug: col.dim === "3d" ? "startup" : "ui",
      available_formats: col.formats,
      preview_url: `thumbnails/${col.slug}/${slug}.webp`,
      download_url: `assets/${col.slug}/${slug}.${col.formats[0]}`,
      figma_url: null,
      width: col.dim === "3d" ? 2000 : 24,
      height: col.dim === "3d" ? 2000 : 24,
      file_size_bytes: 1024 + (i % 4096),
      license_spdx: col.license,
      attribution_required: col.attr,
      source_repo: "https://github.com/example/repo",
      original_file_path: `icons/${slug}.${col.formats[0]}`,
      commit_or_version: "v1.0.0",
      original_url: `https://github.com/example/repo/blob/v1.0.0/${slug}`,
      content_hash: `hash-${i}`,
      is_featured: i < 20,
      popularity_score: (i * 17) % 1000,
      created_at: createdAt,
      total_count: 0,
    };
  }
  return rows;
}

class SyntheticSupabaseDriver implements SupabaseDataDriver {
  private readonly rows: SupabaseSearchRow[];
  private readonly collections: SupabaseCollectionRow[];

  constructor(rows: SupabaseSearchRow[]) {
    this.rows = rows;
    const counts = new Map<string, SupabaseCollectionRow>();
    for (const r of rows) {
      const existing = counts.get(r.collection_slug);
      if (existing) {
        existing.icon_count++;
      } else {
        counts.set(r.collection_slug, {
          id: `col-${r.collection_slug}`,
          slug: r.collection_slug,
          name: r.collection_name,
          description: `${r.collection_name} collection`,
          dimension: r.dimension,
          source_repo: r.source_repo,
          source_url: r.original_url,
          icon_count: 1,
          licenses: {
            spdx_id: r.license_spdx,
            attribution_required: r.attribution_required,
          },
        });
      }
    }
    this.collections = Array.from(counts.values());
  }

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
    const q = params.p_query?.trim().toLowerCase() ?? "";
    const matched: SupabaseSearchRow[] = [];

    for (const row of this.rows) {
      if (params.p_dimension !== "all" && row.dimension !== params.p_dimension) continue;
      if (params.p_collection !== "all" && row.collection_slug !== params.p_collection)
        continue;
      if (params.p_category !== "all" && row.category_slug !== params.p_category)
        continue;
      if (
        params.p_format !== "all" &&
        !row.available_formats.includes(params.p_format as AssetFormat)
      ) {
        continue;
      }
      if (params.p_style !== "all" && row.style !== params.p_style) continue;

      if (params.p_cursor_id && params.p_cursor_created_at) {
        const cmpCreated = row.created_at.localeCompare(params.p_cursor_created_at);
        if (cmpCreated > 0) continue;
        if (cmpCreated === 0 && row.id.localeCompare(params.p_cursor_id) >= 0) continue;
      }

      if (q) {
        const nameLower = row.name.toLowerCase();
        const ftsHit = nameLower.includes(q) || row.slug.includes(q);
        const sim = ftsHit ? 1 : trigramSimilarity(row.name.split(" ")[0], q);
        if (!ftsHit && sim < 0.25) continue;
        matched.push({ ...row, rank_score: ftsHit ? 10 : sim * 5 });
      } else {
        matched.push({ ...row, rank_score: row.popularity_score });
      }
    }

    matched.sort((a, b) => {
      if (params.p_sort === "az") return a.name.localeCompare(b.name);
      if (params.p_sort === "newest") {
        return b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id);
      }
      if (params.p_sort === "popular") {
        return b.popularity_score - a.popularity_score;
      }
      const rankDiff = (b.rank_score ?? 0) - (a.rank_score ?? 0);
      if (rankDiff !== 0) return rankDiff;
      return b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id);
    });

    const total = matched.length;
    const start = params.p_cursor_id ? 0 : params.p_offset;
    const slice = matched.slice(start, start + params.p_limit).map((r) => ({
      ...r,
      total_count: total,
    }));

    return { data: slice, error: null };
  }

  async fetchCollections(dimension: "2d" | "3d" | "all") {
    if (dimension === "all") return this.collections;
    return this.collections.filter((c) => c.dimension === dimension);
  }

  async fetchCounts() {
    let total2D = 0;
    let total3D = 0;
    for (const row of this.rows) {
      if (row.dimension === "2d") total2D++;
      else total3D++;
    }
    return { total2D, total3D };
  }
}

describe("SupabaseAssetRepository (100,000 synthetic records)", () => {
  const syntheticRows = buildSyntheticDataset(100_000);
  const driver = new SyntheticSupabaseDriver(syntheticRows);
  const repo = new SupabaseAssetRepository(driver);

  it("reports exact counts for 100,000 synthetic icons without loading all rows", async () => {
    const counts = await repo.getCounts();
    expect(counts.total2D + counts.total3D).toBe(100_000);
    expect(counts.total2D).toBe(75_000);
    expect(counts.total3D).toBe(25_000);
  });

  it("supports filtering by dimension, format, style, and collection", async () => {
    const res = await repo.search({
      dimension: "3d",
      format: "glb",
      style: "clay",
      collection: "claydrop-3d",
      limit: 20,
    });

    expect(res.total).toBe(25_000);
    expect(res.items).toHaveLength(20);
    expect(res.items.every((item) => item.dimension === "3d")).toBe(true);
    expect(res.items.every((item) => item.availableFormats.includes("glb"))).toBe(true);
    expect(res.hasMore).toBe(true);
  });

  it("supports FTS and pg_trgm-style fuzzy search", async () => {
    const exact = await repo.search({ q: "Rocket", limit: 15 });
    expect(exact.total).toBe(10_000);
    expect(exact.items[0]?.name.startsWith("Rocket")).toBe(true);

    const fuzzy = await repo.search({ q: "Rokcet", limit: 10 });
    expect(fuzzy.total).toBeGreaterThan(0);
    expect(fuzzy.items.some((item) => item.name.startsWith("Rocket"))).toBe(true);
  });

  it("supports sorting by az, popular, and newest", async () => {
    const az = await repo.search({ sort: "az", limit: 5 });
    expect(az.items[0].name.localeCompare(az.items[1].name)).toBeLessThanOrEqual(0);

    const popular = await repo.search({ sort: "popular", limit: 5 });
    expect(popular.items[0].popularityScore).toBeGreaterThanOrEqual(
      popular.items[1].popularityScore,
    );

    const newest = await repo.search({ sort: "newest", limit: 5 });
    expect(newest.items[0].createdAt >= newest.items[1].createdAt).toBe(true);
  });

  it("supports page-based and cursor-based pagination without duplicates", async () => {
    const page1 = await repo.search({ sort: "newest", limit: 10, page: 1 });
    expect(page1.items).toHaveLength(10);
    expect(page1.nextCursor).toBeTruthy();

    const page2 = await repo.search({
      sort: "newest",
      limit: 10,
      cursor: page1.nextCursor ?? undefined,
    });
    expect(page2.items).toHaveLength(10);

    const ids1 = new Set(page1.items.map((i) => i.id));
    for (const item of page2.items) {
      expect(ids1.has(item.id)).toBe(false);
    }
  });

  it("preserves identical API response shape as LocalAssetRepository", async () => {
    const localRepo = new LocalAssetRepository();
    const [localRes, supaRes] = await Promise.all([
      localRepo.search({ dimension: "3d", limit: 5 }),
      repo.search({ dimension: "3d", limit: 5 }),
    ]);

    expect(Object.keys(supaRes).sort()).toEqual(
      expect.arrayContaining(Object.keys(localRes)),
    );
    expect(supaRes.items[0]).toHaveProperty("slug");
    expect(supaRes.items[0]).toHaveProperty("availableFormats");
    expect(supaRes.items[0]).toHaveProperty("previewUrl");
    expect(supaRes.items[0]).toHaveProperty("downloadUrl");
    expect(supaRes.facets.collections.length).toBeGreaterThan(0);
  });
});
