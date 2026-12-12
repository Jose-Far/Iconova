import fs from "node:fs";
import path from "node:path";
import { getServerEnv } from "@/lib/env";
import { executeImportWorker } from "@/scripts/import-worker";

async function main() {
  const env = getServerEnv();
  const hasSupabase = Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    env.SUPABASE_SERVICE_ROLE_KEY,
  );
  const hasR2 = Boolean(
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY,
  );

  console.log("=== Phase 2 Production Readiness Check ===");
  console.log(`ASSET_BACKEND=${env.ASSET_BACKEND}`);
  console.log(`Supabase credentials configured: ${hasSupabase}`);
  console.log(`Cloudflare R2 credentials configured: ${hasR2}`);

  const iconifyRepo = path.join(process.cwd(), "vendor", "iconify-icon-sets");
  if (!fs.existsSync(iconifyRepo)) {
    console.log("Skipping live vendor dry-run (vendor/iconify-icon-sets not found).");
    return;
  }

  const { job } = await executeImportWorker({
    adapterId: "iconify",
    repoPath: "vendor/iconify-icon-sets",
    commitOrVersion: "local-vendor",
    batchSize: 20,
    limit: 60,
    dryRun: true,
  });

  console.log("End-to-end vendor/iconify-icon-sets dry-run:");
  console.log(
    `  status=${job.status} total=${job.totalItems} processed=${job.processedItems} uploaded=${job.uploadedItems} skipped=${job.skippedDuplicates} quarantined=${job.quarantinedItems}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
