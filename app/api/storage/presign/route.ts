import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import {
  isSupportedR2Format,
  R2StorageAdapter,
  R2ValidationError,
} from "@/lib/storage/r2-storage";

const presignRequestSchema = z.object({
  key: z
    .string()
    .min(3)
    .max(256)
    .regex(/^[a-zA-Z0-9/_\-.]+$/, "Invalid storage object key"),
  format: z.string().refine(isSupportedR2Format, "Unsupported asset format"),
  contentType: z.string().optional(),
  expiresInSeconds: z.number().int().min(60).max(3600).optional(),
});

export async function POST(request: NextRequest) {
  const env = getServerEnv();
  const providedSecret = request.headers.get("x-worker-secret") ?? "";

  if (!env.WORKER_SHARED_SECRET || providedSecret !== env.WORKER_SHARED_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = presignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  if (!env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    return NextResponse.json(
      { error: "Cloudflare R2 credentials are not configured" },
      { status: 503 },
    );
  }

  try {
    const r2 = new R2StorageAdapter();
    const signed = await r2.createDirectUploadUrl({
      key: parsed.data.key,
      format: parsed.data.format,
      contentType: parsed.data.contentType,
      expiresInSeconds: parsed.data.expiresInSeconds,
    });
    return NextResponse.json(signed, { status: 200 });
  } catch (err) {
    if (err instanceof R2ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/storage/presign failed:", err);
    return NextResponse.json(
      { error: "Failed to generate presigned upload URL" },
      { status: 500 },
    );
  }
}
