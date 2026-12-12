import crypto from "node:crypto";
import JSZip from "jszip";
import {
  get2DIconBySlug,
  get2DSetById,
  read2DSvgContent,
  type Icon2DItem,
} from "@/lib/icons-2d";
import { evaluateLicensePolicy } from "@/lib/importers/license-policy";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { svgToRasterBuffer } from "@/lib/studio/raster-export";
import { customizeSvg } from "@/lib/studio/svg-editor";

export type BulkExportFormat = "svg" | "png" | "webp" | "json";

export interface BulkExportRequest {
  slugs: string[];
  format: BulkExportFormat;
  width?: number;
  height?: number;
  backgroundColor?: string;
  includeCredits?: boolean;
}

export interface BulkExportJob {
  id: string;
  status: "queued" | "processing" | "ready" | "failed";
  format: BulkExportFormat;
  total: number;
  processed: number;
  fileName: string;
  mimeType: string;
  sizeBytes?: number;
  error?: string;
  createdAt: string;
  completedAt?: string;
  buffer?: Buffer;
}

export class ExportLicenseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportLicenseError";
  }
}

export class ExportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportValidationError";
  }
}

const exportJobs = new Map<string, BulkExportJob>();

export function getBulkExportJob(jobId: string): BulkExportJob | undefined {
  return exportJobs.get(jobId);
}

export function deleteBulkExportJob(jobId: string): boolean {
  return exportJobs.delete(jobId);
}

export function cleanupExpiredExportJobs(
  maxAgeMs = 15 * 60 * 1000,
  nowMs = Date.now(),
): number {
  let removed = 0;
  for (const [id, job] of exportJobs.entries()) {
    const createdMs = new Date(job.createdAt).getTime();
    if (nowMs - createdMs >= maxAgeMs) {
      exportJobs.delete(id);
      removed++;
    }
  }
  return removed;
}

export function buildCreditsDocument(icons: Icon2DItem[]): string {
  const bySet = new Map<
    string,
    {
      name: string;
      license: string;
      sourceUrl: string;
      attributionRequired: boolean;
      icons: string[];
    }
  >();

  for (const icon of icons) {
    const setMeta = get2DSetById(icon.set);
    const existing = bySet.get(icon.set);
    if (existing) {
      existing.icons.push(icon.slug);
    } else {
      bySet.set(icon.set, {
        name: setMeta?.name ?? icon.set,
        license: icon.license,
        sourceUrl: icon.sourceUrl,
        attributionRequired: setMeta?.attributionRequired ?? false,
        icons: [icon.slug],
      });
    }
  }

  const lines: string[] = [
    `${SITE_NAME} — Open-Source 2D Icon Export Credits & Licenses`,
    `Exported from: ${SITE_URL}`,
    `Total icons: ${icons.length}`,
    "",
    "=============================================================================",
    "SOURCE COLLECTIONS & LICENSE REQUIREMENTS",
    "=============================================================================",
    "",
  ];

  for (const entry of bySet.values()) {
    lines.push(`Set: ${entry.name}`);
    lines.push(`License: ${entry.license}`);
    lines.push(
      `Attribution Required: ${entry.attributionRequired ? "YES" : "Keep license notice"}`,
    );
    lines.push(`Source URL: ${entry.sourceUrl}`);
    lines.push(`Icons (${entry.icons.length}): ${entry.icons.join(", ")}`);
    lines.push("");
  }

  return lines.join("\n");
}

export function resolveAndValidateExportIcons(slugs: string[]): Icon2DItem[] {
  const uniqueSlugs = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean)));
  if (uniqueSlugs.length === 0) {
    throw new ExportValidationError("At least one icon slug must be provided.");
  }

  const resolved: Icon2DItem[] = [];
  for (const slug of uniqueSlugs) {
    const icon = get2DIconBySlug(slug);
    if (!icon) {
      throw new ExportValidationError(`Unknown 2D icon slug: "${slug}"`);
    }
    const setMeta = get2DSetById(icon.set);
    const licenseCheck = evaluateLicensePolicy({
      licenseIdentifier: icon.license,
      collectionName: setMeta?.name ?? icon.set,
      repoUrl: icon.sourceUrl,
    });
    if (!licenseCheck.allowed) {
      throw new ExportLicenseError(
        `Export blocked for "${icon.slug}" (${icon.license}): ${licenseCheck.reason}`,
      );
    }
    resolved.push(icon);
  }

  return resolved;
}

export async function generateBulkExportArchive(
  request: BulkExportRequest,
  onProgress?: (processed: number, total: number) => void,
): Promise<{ buffer: Buffer; fileName: string; mimeType: string; total: number }> {
  const icons = resolveAndValidateExportIcons(request.slugs);
  const width = Math.min(1024, Math.max(16, Math.round(request.width ?? 512)));
  const height = Math.min(1024, Math.max(16, Math.round(request.height ?? 512)));
  const backgroundColor = request.backgroundColor ?? "transparent";
  const includeCredits = request.includeCredits !== false;

  const metadataPayload = icons.map((icon) => {
    const setMeta = get2DSetById(icon.set);
    return {
      slug: icon.slug,
      name: icon.name,
      set: icon.set,
      setName: setMeta?.name ?? icon.set,
      license: icon.license,
      attributionRequired: setMeta?.attributionRequired ?? false,
      sourceUrl: icon.sourceUrl,
      tags: icon.tags,
      svgPath: icon.svgPath,
    };
  });

  if (request.format === "json") {
    const jsonBuffer = Buffer.from(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          source: SITE_URL,
          count: icons.length,
          icons: metadataPayload,
        },
        null,
        2,
      ),
      "utf8",
    );
    onProgress?.(icons.length, icons.length);
    return {
      buffer: jsonBuffer,
      fileName: `claydrop-2d-metadata-${icons.length}.json`,
      mimeType: "application/json; charset=utf-8",
      total: icons.length,
    };
  }

  const zip = new JSZip();
  const folder = zip.folder("icons");

  for (let i = 0; i < icons.length; i++) {
    const icon = icons[i];
    const rawSvg = read2DSvgContent(icon);
    if (!rawSvg) {
      throw new ExportValidationError(`Missing SVG source file for "${icon.slug}"`);
    }

    if (request.format === "svg") {
      const sizedSvg = customizeSvg(rawSvg, { width, height, backgroundColor });
      folder?.file(`${icon.slug}.svg`, sizedSvg);
    } else {
      const preparedSvg = customizeSvg(rawSvg, {
        width,
        height,
        backgroundColor,
      });
      const raster = await svgToRasterBuffer(preparedSvg, {
        format: request.format,
        width,
        height,
        backgroundColor,
      });
      folder?.file(`${icon.slug}.${request.format}`, raster.buffer);
    }

    onProgress?.(i + 1, icons.length);
  }

  zip.file("metadata.json", JSON.stringify(metadataPayload, null, 2));
  if (includeCredits) {
    zip.file("CREDITS-AND-LICENSES.txt", buildCreditsDocument(icons));
  }

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return {
    buffer,
    fileName: `claydrop-2d-${request.format}-${icons.length}-icons.zip`,
    mimeType: "application/zip",
    total: icons.length,
  };
}

export async function startBulkExportJob(
  request: BulkExportRequest,
  options?: { synchronous?: boolean },
): Promise<BulkExportJob> {
  cleanupExpiredExportJobs();
  // Validate slugs & licenses upfront before queueing
  const icons = resolveAndValidateExportIcons(request.slugs);
  const id = crypto.randomUUID();
  const isJson = request.format === "json";

  const job: BulkExportJob = {
    id,
    status: "processing",
    format: request.format,
    total: icons.length,
    processed: 0,
    fileName: isJson
      ? `claydrop-2d-metadata-${icons.length}.json`
      : `claydrop-2d-${request.format}-${icons.length}-icons.zip`,
    mimeType: isJson ? "application/json; charset=utf-8" : "application/zip",
    createdAt: new Date().toISOString(),
  };

  exportJobs.set(id, job);

  const runWork = async () => {
    try {
      const result = await generateBulkExportArchive(request, (processed) => {
        const current = exportJobs.get(id);
        if (current) {
          current.processed = processed;
        }
      });
      const current = exportJobs.get(id);
      if (current) {
        current.status = "ready";
        current.processed = result.total;
        current.fileName = result.fileName;
        current.mimeType = result.mimeType;
        current.sizeBytes = result.buffer.length;
        current.buffer = result.buffer;
        current.completedAt = new Date().toISOString();
      }
    } catch (err) {
      const current = exportJobs.get(id);
      if (current) {
        current.status = "failed";
        current.error = err instanceof Error ? err.message : String(err);
      }
    }
  };

  if (options?.synchronous || icons.length <= 20) {
    await runWork();
  } else {
    void runWork();
  }

  return exportJobs.get(id)!;
}
