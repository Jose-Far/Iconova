import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("https://claydrop.com"),
  NEXT_PUBLIC_SITE_NAME: z.string().min(1).default("ClayDrop"),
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
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "https://claydrop.com",
  NEXT_PUBLIC_SITE_NAME: process.env.NEXT_PUBLIC_SITE_NAME || "ClayDrop",
  NEXT_PUBLIC_CDN_URL: process.env.NEXT_PUBLIC_CDN_URL || "",
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
});

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in client-side code.");
  }
  return serverEnvSchema.parse(process.env);
}

/**
 * Resolves a relative asset path (/previews/..., /icons-2d/...) against
 * NEXT_PUBLIC_CDN_URL when Cloudflare R2 CDN delivery is configured.
 */
export function resolveCdnUrl(relativePath: string): string {
  const base = publicEnv.NEXT_PUBLIC_CDN_URL.replace(/\/+$/, "");
  if (!base) return relativePath;
  const cleanPath = relativePath.startsWith("/") ? relativePath : `/${relativePath}`;
  return `${base}${cleanPath}`;
}
