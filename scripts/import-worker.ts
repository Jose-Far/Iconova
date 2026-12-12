import path from "node:path";
import { getImporterAdapter } from "@/lib/importers/adapters";
import { NodeAdapterFileSystem } from "@/lib/importers/fs-adapter";
import {
  ImportJobRunner,
  InMemoryImportMetadataSink,
  type ImportMetadataSink,
} from "@/lib/importers/job-runner";
import { SupabaseImportMetadataSink } from "@/lib/importers/supabase-sink";
import { InMemoryR2Transport, R2StorageAdapter } from "@/lib/storage/r2-storage";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export interface WorkerCliArgs {
  adapterId: string;
  repoPath: string;
  commitOrVersion: string;
  batchSize: number;
  limit?: number;
  resumeJobId?: string;
  dryRun: boolean;
}

export function parseWorkerArgs(argv: string[]): WorkerCliArgs {
  const args: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }

  const adapterId = String(args.adapter ?? "iconify");
  const repoPath = String(args.repo ?? path.join("vendor", "iconify-icon-sets"));
  const commitOrVersion = String(args.version ?? "HEAD");
  const batchSize = Math.max(1, Number(args.batch ?? 25));
  const limit = args.limit !== undefined ? Math.max(1, Number(args.limit)) : undefined;
  const resumeJobId = typeof args.resume === "string" ? args.resume : undefined;
  const dryRun = Boolean(args["dry-run"]);

  return {
    adapterId,
    repoPath,
    commitOrVersion,
    batchSize,
    limit,
    resumeJobId,
    dryRun,
  };
}

export async function executeImportWorker(
  options: WorkerCliArgs,
  deps?: {
    sink?: ImportMetadataSink;
    storage?: R2StorageAdapter;
    signal?: AbortSignal;
  },
) {
  const adapter = getImporterAdapter(options.adapterId);
  if (!adapter) {
    throw new Error(`Unknown importer adapter "${options.adapterId}"`);
  }

  const useDryRun = options.dryRun || !isSupabaseConfigured();

  const sink: ImportMetadataSink =
    deps?.sink ??
    (useDryRun ? new InMemoryImportMetadataSink() : new SupabaseImportMetadataSink());

  const storage: R2StorageAdapter =
    deps?.storage ??
    (useDryRun
      ? new R2StorageAdapter({
          bucketName: "dry-run-bucket",
          publicBaseUrl: "https://dry-run-cdn.local",
          transport: new InMemoryR2Transport(),
        })
      : new R2StorageAdapter());

  const runner = new ImportJobRunner();

  const job = await runner.run({
    adapter,
    context: {
      repoRoot: options.repoPath,
      commitOrVersion: options.commitOrVersion,
      fs: new NodeAdapterFileSystem(),
      limit: options.limit,
    },
    storage,
    sink,
    batchSize: options.batchSize,
    resumeJobId: options.resumeJobId,
    onBeforeItem: (index) => {
      if (deps?.signal?.aborted) {
        throw new Error(`Graceful shutdown requested at item ${index}`);
      }
    },
  });

  return { job, sink, dryRun: useDryRun };
}

async function runCli() {
  const parsed = parseWorkerArgs(process.argv.slice(2));
  const controller = new AbortController();

  const handleShutdown = (sig: string) => {
    console.warn(
      `[worker] Received ${sig}; finishing active item and saving checkpoint...`,
    );
    controller.abort();
  };

  process.on("SIGINT", () => handleShutdown("SIGINT"));
  process.on("SIGTERM", () => handleShutdown("SIGTERM"));

  console.log(
    `[worker] Adapter=${parsed.adapterId} Repo=${parsed.repoPath} Batch=${parsed.batchSize} DryRun=${parsed.dryRun}`,
  );

  const { job, dryRun } = await executeImportWorker(parsed, {
    signal: controller.signal,
  });

  console.log(
    `[worker] Job ${job.id} (${job.status}, dryRun=${dryRun}): total=${job.totalItems}, processed=${job.processedItems}, uploaded=${job.uploadedItems}, skipped=${job.skippedDuplicates}, quarantined=${job.quarantinedItems}, failed=${job.failedItems}`,
  );
}

const isDirectExecution =
  typeof process !== "undefined" &&
  process.argv[1] &&
  path.basename(process.argv[1]).startsWith("import-worker");

if (isDirectExecution) {
  runCli().catch((err) => {
    console.error("[worker] Failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
