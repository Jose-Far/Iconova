import { z } from "zod";

function normalizeBaseUrl(raw?: string): string {
  const cleaned = (raw ?? "").trim().replace(/\/+$/, "");
  if (!cleaned) return "";
  return cleaned;
}

const resolvedSiteUrl =
  normalizeBaseUrl(process.env.SITE_URL) ||
  normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "") ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
  "http://localhost:3000";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SITE_NAME: z.string().min(1).default("ICONOVA"),
  NEXT_PUBLIC_ASSET_BASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_CDN_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
});

const serverEnvSchema = publicEnvSchema.extend({
  ASSET_BACKEND: z.enum(["local", "supabase"]).default("local"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  R2_ACCOUNT_ID: z.string().optional().default(""),
  R2_ACCESS_KEY_ID: z.string().optional().default(""),
  R2_SECRET_ACCESS_KEY: z.string().optional().default(""),
  R2_BUCKET_NAME: z.string().default("icon-platform-assets"),
  R2_PUBLIC_BASE_URL: z.string().optional().default(""),
  WORKER_SHARED_SECRET: z.string().optional().default(""),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: resolvedSiteUrl,
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME || "ICONOVA",
  NEXT_PUBLIC_ASSET_BASE_URL:
    process.env.NEXT_PUBLIC_ASSET_BASE_URL || process.env.NEXT_PUBLIC_CDN_URL || "",
  NEXT_PUBLIC_CDN_URL: process.env.NEXT_PUBLIC_CDN_URL || "",
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
});

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in client-side code.");
  }
  return serverEnvSchema.parse({
    ...process.env,
    NEXT_PUBLIC_SITE_URL: resolvedSiteUrl,
  });
}

/**
 * Resolves any relative asset path (/previews/..., /downloads/..., /svgs/..., /icons-2d/...)
 * against NEXT_PUBLIC_ASSET_BASE_URL (or NEXT_PUBLIC_CDN_URL fallback), defaulting to local /public.
 */
export function resolveAssetUrl(assetPath?: string): string {
  if (!assetPath) return "";
  if (/^(https?:)?\/\/|^data:|^blob:/i.test(assetPath)) {
    return assetPath;
  }
  const base = (
    process.env.NEXT_PUBLIC_ASSET_BASE_URL ||
    publicEnv.NEXT_PUBLIC_ASSET_BASE_URL ||
    process.env.NEXT_PUBLIC_CDN_URL ||
    ""
  ).replace(/\/+$/, "");
  const cleanPath = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}

export const resolveCdnUrl = resolveAssetUrl;
