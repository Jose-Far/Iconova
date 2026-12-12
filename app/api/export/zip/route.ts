import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  ExportLicenseError,
  ExportValidationError,
  startBulkExportJob,
} from "@/lib/export/export-jobs";

const zipRequestSchema = z.object({
  slugs: z.array(z.string().min(1)).min(1).max(1000),
  format: z.enum(["svg", "png", "webp", "json"]).default("svg"),
  width: z.number().int().min(16).max(1024).optional().default(512),
  height: z.number().int().min(16).max(1024).optional().default(512),
  backgroundColor: z.string().optional().default("transparent"),
  includeCredits: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = zipRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid export request", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const job = await startBulkExportJob(parsed.data);
    return NextResponse.json(
      {
        jobId: job.id,
        status: job.status,
        format: job.format,
        total: job.total,
        processed: job.processed,
        fileName: job.fileName,
        sizeBytes: job.sizeBytes,
        statusUrl: `/api/export/jobs/${job.id}`,
        downloadUrl: `/api/export/jobs/${job.id}?download=1`,
      },
      { status: job.status === "ready" ? 200 : 202 },
    );
  } catch (err) {
    if (err instanceof ExportLicenseError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof ExportValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/export/zip failed:", err);
    return NextResponse.json(
      { error: "Failed to start bulk export job" },
      { status: 500 },
    );
  }
}
