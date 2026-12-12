import crypto from "node:crypto";
import { evaluateLicensePolicy } from "@/lib/importers/license-policy";
import { normalizeImportedAsset, normalizeSlug } from "@/lib/importers/normalize";
import type {
  ImporterAdapter,
  ImporterContext,
  NormalizedAssetRecord,
  QuarantinedAssetRecord,
  RawRepoAsset,
} from "@/lib/importers/types";
import { computeSha256, type R2StorageAdapter } from "@/lib/storage/r2-storage";

export type ImportJobStatus = "pending" | "running" | "completed" | "failed";

export interface ImportLogEntry {
  jobId: string;
  level: "info" | "warn" | "error";
  message: string;
  context?: Record<string, unknown>;
  createdAt: string;
}

export interface ImportJobState {
  id: string;
  adapter: string;
  sourceRepo: string;
  status: ImportJobStatus;
  totalItems: number;
  processedItems: number;
  uploadedItems: number;
  skippedDuplicates: number;
  quarantinedItems: number;
  failedItems: number;
  cursorState: { nextIndex: number; lastSlug?: string };
  errorLog?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface ImportMetadataSink {
  createJob(input: { adapter: string; sourceRepo: string }): Promise<ImportJobState>;
  getJob(jobId: string): Promise<ImportJobState | null>;
  updateJob(jobId: string, patch: Partial<ImportJobState>): Promise<ImportJobState>;
  appendLog(entry: ImportLogEntry): Promise<void>;
  hasChecksum(checksum: string): Promise<boolean>;
  upsertNormalizedAsset(asset: NormalizedAssetRecord): Promise<void>;
  quarantineAsset(record: QuarantinedAssetRecord): Promise<void>;
}

export class InMemoryImportMetadataSink implements ImportMetadataSink {
  public readonly jobs = new Map<string, ImportJobState>();
  public readonly logs: ImportLogEntry[] = [];
  public readonly assets = new Map<string, NormalizedAssetRecord>();
  public readonly checksums = new Set<string>();
  public readonly quarantined: QuarantinedAssetRecord[] = [];

  async createJob(input: {
    adapter: string;
    sourceRepo: string;
  }): Promise<ImportJobState> {
    const job: ImportJobState = {
      id: crypto.randomUUID(),
      adapter: input.adapter,
      sourceRepo: input.sourceRepo,
      status: "pending",
      totalItems: 0,
      processedItems: 0,
      uploadedItems: 0,
      skippedDuplicates: 0,
      quarantinedItems: 0,
      failedItems: 0,
      cursorState: { nextIndex: 0 },
      createdAt: new Date().toISOString(),
    };
    this.jobs.set(job.id, job);
    return job;
  }

  async getJob(jobId: string): Promise<ImportJobState | null> {
    return this.jobs.get(jobId) ?? null;
  }

  async updateJob(
    jobId: string,
    patch: Partial<ImportJobState>,
  ): Promise<ImportJobState> {
    const current = this.jobs.get(jobId);
    if (!current) throw new Error(`Import job not found: ${jobId}`);
    const updated: ImportJobState = {
      ...current,
      ...patch,
      cursorState: patch.cursorState ?? current.cursorState,
    };
    this.jobs.set(jobId, updated);
    return updated;
  }

  async appendLog(entry: ImportLogEntry): Promise<void> {
    this.logs.push(entry);
  }

  async hasChecksum(checksum: string): Promise<boolean> {
    return this.checksums.has(checksum);
  }

  async upsertNormalizedAsset(asset: NormalizedAssetRecord): Promise<void> {
    this.checksums.add(asset.checksum);
    const existing = this.assets.get(asset.id);
    if (existing) {
      const formats = Array.from(
        new Set([...existing.availableFormats, ...asset.availableFormats]),
      );
      this.assets.set(asset.id, {
        ...existing,
        availableFormats: formats,
      });
      return;
    }
    this.assets.set(asset.id, asset);
  }

  async quarantineAsset(record: QuarantinedAssetRecord): Promise<void> {
    this.quarantined.push(record);
  }
}

export interface RunImportJobOptions {
  adapter: ImporterAdapter;
  context: ImporterContext;
  storage: R2StorageAdapter;
  sink: ImportMetadataSink;
  batchSize?: number;
  maxItemRetries?: number;
  retryDelayMs?: number;
  resumeJobId?: string;
  /** Optional test hook called before processing an item index to simulate crashes/interruptions. */
  onBeforeItem?: (index: number, item: RawRepoAsset) => void | Promise<void>;
}

export class ImportJobRunner {
  async run(options: RunImportJobOptions): Promise<ImportJobState> {
    const batchSize = Math.max(1, options.batchSize ?? 25);
    const maxRetries = Math.max(1, options.maxItemRetries ?? 3);
    const retryDelayMs = options.retryDelayMs ?? 50;

    let job: ImportJobState | null = options.resumeJobId
      ? await options.sink.getJob(options.resumeJobId)
      : null;

    if (!job) {
      job = await options.sink.createJob({
        adapter: options.adapter.id,
        sourceRepo: options.adapter.repoUrl,
      });
    }

    const rawAssets = await options.adapter.readAssets(options.context);

    job = await options.sink.updateJob(job.id, {
      status: "running",
      totalItems: rawAssets.length,
      startedAt: job.startedAt ?? new Date().toISOString(),
      errorLog: undefined,
    });

    await options.sink.appendLog({
      jobId: job.id,
      level: "info",
      message: `Starting import job at cursor index ${job.cursorState.nextIndex} of ${rawAssets.length}`,
      createdAt: new Date().toISOString(),
    });

    let startIndex = job.cursorState.nextIndex;
    let lastCompletedIndex = startIndex - 1;
    let processed = job.processedItems;
    let uploaded = job.uploadedItems;
    let skipped = job.skippedDuplicates;
    let quarantined = job.quarantinedItems;
    let failed = job.failedItems;

    try {
      while (startIndex < rawAssets.length) {
        const batchEnd = Math.min(rawAssets.length, startIndex + batchSize);

        for (let idx = startIndex; idx < batchEnd; idx++) {
          const raw = rawAssets[idx];
          if (options.onBeforeItem) {
            await options.onBeforeItem(idx, raw);
          }

          const checksum = computeSha256(raw.payload);
          const slug = normalizeSlug(raw.rawName);

          // 1. License gate — quarantine unknown or incompatible licenses
          const licenseEval = evaluateLicensePolicy({
            licenseIdentifier: raw.licenseIdentifier,
            redistributionAllowed: raw.redistributionAllowed,
            collectionName: raw.collectionName,
            repoUrl: raw.repoUrl,
            attributionRequirements: raw.attributionRequirements,
          });

          if (!licenseEval.allowed) {
            quarantined++;
            processed++;
            await options.sink.quarantineAsset({
              adapter: raw.adapterId,
              sourceRepo: raw.repoUrl,
              originalFilePath: raw.originalFilePath,
              commitOrVersion: raw.commitOrVersion,
              licenseIdentifier: raw.licenseIdentifier || "Unknown",
              licenseUrl: raw.licenseUrl,
              reason: licenseEval.reason ?? "Incompatible license",
              checksum,
              rawMetadata: {
                rawName: raw.rawName,
                collectionSlug: raw.collectionSlug,
                format: raw.format,
              },
              createdAt: new Date().toISOString(),
            });
            await options.sink.appendLog({
              jobId: job.id,
              level: "warn",
              message: `Quarantined ${raw.originalFilePath}: ${licenseEval.reason}`,
              createdAt: new Date().toISOString(),
            });
            lastCompletedIndex = idx;
            continue;
          }

          // 2. Duplicate checksum check — never re-upload matching assets
          const existsInSink = await options.sink.hasChecksum(checksum);
          const existsInR2 = options.storage.hasChecksum(checksum);
          if (existsInSink || existsInR2) {
            skipped++;
            processed++;
            await options.sink.appendLog({
              jobId: job.id,
              level: "info",
              message: `Skipped duplicate checksum ${checksum.slice(0, 12)} for ${slug}`,
              createdAt: new Date().toISOString(),
            });
            lastCompletedIndex = idx;
            continue;
          }

          // 3. Upload asset (and optional preview thumbnail) with retry
          const key = options.storage.buildAssetKey(raw.collectionSlug, slug, raw.format);

          let uploadResult = null;
          let lastError: unknown;

          for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
              uploadResult = await options.storage.uploadAsset({
                key,
                body: raw.payload,
                format: raw.format,
                metadata: {
                  slug,
                  license: licenseEval.spdxId,
                  sourceRepo: raw.repoUrl,
                  originalUrl: raw.originalUrl,
                },
              });
              break;
            } catch (err) {
              lastError = err;
              if (attempt < maxRetries && retryDelayMs > 0) {
                await new Promise((resolve) =>
                  setTimeout(resolve, retryDelayMs * attempt),
                );
              }
            }
          }

          if (!uploadResult) {
            failed++;
            processed++;
            await options.sink.appendLog({
              jobId: job.id,
              level: "error",
              message: `Failed uploading ${raw.originalFilePath}: ${String(lastError)}`,
              createdAt: new Date().toISOString(),
            });
            lastCompletedIndex = idx;
            continue;
          }

          let previewUrl = uploadResult.cdnUrl;
          if (raw.previewPayload) {
            const thumb = await options.storage.uploadThumbnail(
              raw.collectionSlug,
              slug,
              raw.previewPayload,
              raw.previewFormat ?? "webp",
            );
            previewUrl = thumb.cdnUrl;
          }

          const normalized = normalizeImportedAsset({
            raw,
            license: licenseEval,
            storageKey: uploadResult.key,
            storageUrl: uploadResult.cdnUrl,
            previewUrl,
          });

          await options.sink.upsertNormalizedAsset(normalized);
          if (uploadResult.skippedDuplicate) {
            skipped++;
          } else {
            uploaded++;
          }
          processed++;
          lastCompletedIndex = idx;
        }

        // Persist batch checkpoint for resumability
        startIndex = batchEnd;
        job = await options.sink.updateJob(job.id, {
          processedItems: processed,
          uploadedItems: uploaded,
          skippedDuplicates: skipped,
          quarantinedItems: quarantined,
          failedItems: failed,
          cursorState: {
            nextIndex: startIndex,
            lastSlug: rawAssets[batchEnd - 1]?.rawName,
          },
        });
      }

      job = await options.sink.updateJob(job.id, {
        status: "completed",
        completedAt: new Date().toISOString(),
      });

      await options.sink.appendLog({
        jobId: job.id,
        level: "info",
        message: `Completed import: uploaded=${uploaded}, skipped=${skipped}, quarantined=${quarantined}, failed=${failed}`,
        createdAt: new Date().toISOString(),
      });

      return job;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      const resumeIndex = lastCompletedIndex + 1;
      await options.sink.updateJob(job.id, {
        status: "failed",
        processedItems: processed,
        uploadedItems: uploaded,
        skippedDuplicates: skipped,
        quarantinedItems: quarantined,
        failedItems: failed,
        cursorState: { nextIndex: resumeIndex },
        errorLog: errorMessage,
      });
      await options.sink.appendLog({
        jobId: job.id,
        level: "error",
        message: `Import job interrupted at index ${resumeIndex}: ${errorMessage}`,
        createdAt: new Date().toISOString(),
      });
      throw err;
    }
  }
}
