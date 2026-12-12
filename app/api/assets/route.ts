import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assetRepository } from "@/lib/repositories/asset-repository";

const querySchema = z.object({
  q: z.string().max(120).optional(),
  dimension: z.enum(["all", "2d", "3d"]).optional().default("all"),
  category: z.string().max(64).optional(),
  collection: z.string().max(64).optional(),
  format: z
    .enum([
      "all",
      "svg",
      "png",
      "webp",
      "jpg",
      "gif",
      "lottie",
      "glb",
      "gltf",
      "obj",
      "fbx",
      "stl",
      "usdz",
      "blend",
    ])
    .optional()
    .default("all"),
  sort: z.enum(["relevance", "newest", "az", "popular"]).optional().default("relevance"),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(48),
  cursor: z.string().max(256).optional(),
});

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = querySchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query parameters",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const result = await assetRepository.search(parsed.data);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("GET /api/assets failed:", error);
    return NextResponse.json({ error: "Failed to query asset catalog" }, { status: 500 });
  }
}
