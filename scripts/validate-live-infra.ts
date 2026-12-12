import fs from "node:fs";
import path from "node:path";
import { getServerEnv } from "@/lib/env";
import { getImporterAdapter } from "@/lib/importers/adapters";
import { InMemoryAdapterFileSystem } from "@/lib/importers/fs-adapter";
import { ImportJobRunner, InMemoryImportMetadataSink } from "@/lib/importers/job-runner";
import { SupabaseAssetRepository } from "@/lib/repositories/supabase-asset-repository";
import {
  computeSha256,
  InMemoryR2Transport,
  R2StorageAdapter,
} from "@/lib/storage/r2-storage";
import { createSupabaseAnonClient, isSupabaseConfigured } from "@/lib/supabase/client";

async function validateSupabaseLive() {
  if (!isSupabaseConfigured()) {
    console.log(
      "[SKIP] Supabase live check: NEXT_PUBLIC_SUPABASE_URL / ANON_KEY not set.",
    );
    return;
  }

  const repo = new SupabaseAssetRepository();
  const counts = await repo.getCounts();
  console.log(`[PASS] Supabase counts: 2D=${counts.total2D}, 3D=${counts.total3D}`);

  const searchRes = await repo.search({ q: "arrow", limit: 5, page: 1 });
  console.log(
    `[PASS] Supabase search_assets RPC: total=${searchRes.total}, returned=${searchRes.items.length}`,
  );

  // RLS verification: anon key must not be allowed to insert into icons
  const anon = createSupabaseAnonClient();
  const { error: rlsErr } = await anon.from("icons").insert({
    slug: "rls-probe-should-fail",
    name: "RLS Probe",
    dimension: "2d",
    collection_id: "00000000-0000-0000-0000-000000000000",
    primary_format: "svg",
    preview_url: "/test.svg",
    download_url: "/test.svg",
  });
  if (!rlsErr) {
    throw new Error("RLS check failed: anon key was permitted to insert into icons");
  }
  console.log("[PASS] Supabase RLS blocked anonymous write to icons table.");
}

async function validateR2Live() {
  const env = getServerEnv();
  if (!env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    console.log(
      "[SKIP] Cloudflare R2 live check: R2_ACCOUNT_ID / ACCESS_KEY_ID / SECRET_ACCESS_KEY not set.",
    );
    return;
  }

  const r2 = new R2StorageAdapter();
  const probeKey = `health-probes/probe-${Date.now()}.svg`;
  const svg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>`,
    "utf8",
  );
  const sha = computeSha256(svg);

  const presigned = await r2.createDirectUploadUrl({
    key: probeKey,
    format: "svg",
    expiresInSeconds: 120,
  });

  const putRes = await fetch(presigned.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
    body: svg,
  });
  if (!putRes.ok) {
    throw new Error(`R2 presigned PUT failed: ${putRes.status} ${putRes.statusText}`);
  }

  const downloaded = await r2.downloadAsset(probeKey);
  if (!downloaded || computeSha256(downloaded.body) !== sha) {
    throw new Error("R2 downloaded payload checksum mismatch");
  }
  console.log(
    `[PASS] Cloudflare R2 presigned PUT & GET verified (sha256=${sha.slice(0, 12)}).`,
  );
}

async function validateRealVendorImporterDryRun() {
  const iconifyDir = path.join(process.cwd(), "vendor", "iconify-icon-sets");
  if (!fs.existsSync(iconifyDir)) {
    console.log("[SKIP] vendor/iconify-icon-sets not present on disk.");
    return;
  }

  // Construct an in-memory subset referencing real files from vendor/iconify-icon-sets
  // covering permissive (tabler MIT, solar CC-BY-4.0) and restricted (gpl / nc) collections
  const collectionsRaw = JSON.parse(
    fs.readFileSync(path.join(iconifyDir, "collections.json"), "utf8"),
  ) as Record<
    string,
    { name?: string; license?: { title?: string; spdx?: string; url?: string } }
  >;

  const pickedPrefixes = ["tabler", "solar", "academicons", "fa-solid"].filter((p) =>
    Boolean(collectionsRaw[p]),
  );

  // Also include any GPL or CC-BY-NC set present in collections.json to test quarantine on real repo data
  const restrictedPrefix = Object.entries(collectionsRaw).find(([, meta]) => {
    const lic = meta.license?.spdx ?? meta.license?.title ?? "";
    return /GPL|CC BY-NC|CC BY-SA/i.test(lic);
  })?.[0];
  if (restrictedPrefix) pickedPrefixes.push(restrictedPrefix);

  const subsetCollections: Record<string, unknown> = {};
  const memFs = new InMemoryAdapterFileSystem();

  for (const prefix of pickedPrefixes) {
    subsetCollections[prefix] = collectionsRaw[prefix];
    const jsonFile = path.join(iconifyDir, "json", `${prefix}.json`);
    if (fs.existsSync(jsonFile)) {
      const parsed = JSON.parse(fs.readFileSync(jsonFile, "utf8")) as {
        prefix: string;
        width?: number;
        height?: number;
        icons: Record<string, unknown>;
      };
      const firstFive = Object.fromEntries(Object.entries(parsed.icons).slice(0, 5));
      memFs.setFile(
        `iconify/json/${prefix}.json`,
        JSON.stringify({ ...parsed, icons: firstFive }),
      );
    }
  }
  memFs.setFile("iconify/collections.json", JSON.stringify(subsetCollections));

  const adapter = getImporterAdapter("iconify")!;
  const transport = new InMemoryR2Transport();
  const storage = new R2StorageAdapter({
    bucketName: "dry-run-bucket",
    publicBaseUrl: "https://dry-run-cdn.local",
    transport,
  });
  const sink = new InMemoryImportMetadataSink();
  const runner = new ImportJobRunner();

  const job = await runner.run({
    adapter,
    context: { repoRoot: "iconify", commitOrVersion: "vendor-real", fs: memFs },
    storage,
    sink,
    batchSize: 5,
  });

  console.log(
    `[PASS] Real Iconify dry-run (mixed licenses): total=${job.totalItems}, uploaded=${job.uploadedItems}, quarantined=${job.quarantinedItems}, skipped=${job.skippedDuplicates}`,
  );
}

async function main() {
  console.log("=== Pre-Phase 4 Live Infrastructure Validation ===");
  await validateSupabaseLive();
  await validateR2Live();
  await validateRealVendorImporterDryRun();
}

main().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
