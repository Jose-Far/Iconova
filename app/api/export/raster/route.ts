import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { evaluateLicensePolicy } from "@/lib/importers/license-policy";
import { SITE_URL } from "@/lib/site";
import { svgToRasterBuffer } from "@/lib/studio/raster-export";
import { SvgValidationError } from "@/lib/studio/svg-editor";

const rasterRequestSchema = z.object({
  svg: z.string().min(1).max(200_000),
  slug: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/i),
  format: z.enum(["png", "webp"]),
  width: z.number().int().min(16).max(2048),
  height: z.number().int().min(16).max(2048),
  backgroundColor: z.string().optional().default("transparent"),
  license: z.string().optional(),
  sourceUrl: z.string().optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = rasterRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid export parameters", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  if (parsed.data.license) {
    const check = evaluateLicensePolicy({
      licenseIdentifier: parsed.data.license,
      collectionName: parsed.data.slug,
      repoUrl: parsed.data.sourceUrl ?? SITE_URL,
    });
    if (!check.allowed) {
      return NextResponse.json(
        { error: check.reason ?? "License prohibits export" },
        { status: 403 },
      );
    }
  }

  try {
    const raster = await svgToRasterBuffer(parsed.data.svg, {
      format: parsed.data.format,
      width: parsed.data.width,
      height: parsed.data.height,
      backgroundColor: parsed.data.backgroundColor,
    });

    const filename = `${parsed.data.slug}-${raster.width}x${raster.height}.${parsed.data.format}`;
    return new NextResponse(new Uint8Array(raster.buffer), {
      status: 200,
      headers: {
        "Content-Type": raster.mimeType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        ...(parsed.data.license ? { "X-Asset-License": parsed.data.license } : {}),
        ...(parsed.data.sourceUrl ? { "X-Asset-Source": parsed.data.sourceUrl } : {}),
      },
    });
  } catch (err) {
    if (err instanceof SvgValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/export/raster failed:", err);
    return NextResponse.json({ error: "Failed to rasterize SVG" }, { status: 500 });
  }
}
