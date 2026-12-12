import { createSupabaseAdminClient } from "@/lib/supabase/client";
import type {
  ImportJobState,
  ImportLogEntry,
  ImportMetadataSink,
} from "@/lib/importers/job-runner";
import type {
  NormalizedAssetRecord,
  QuarantinedAssetRecord,
} from "@/lib/importers/types";

/**
 * Production Supabase implementation of ImportMetadataSink.
 * Uses the server-only service role client; never import in client components.
 */
export class SupabaseImportMetadataSink implements ImportMetadataSink {
  async createJob(input: {
    adapter: string;
    sourceRepo: string;
  }): Promise<ImportJobState> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("import_jobs")
      .insert({
        adapter: input.adapter,
        source_repo: input.sourceRepo,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(`Failed to create import job: ${error?.message}`);
    }

    return {
      id: data.id as string,
      adapter: data.adapter as string,
      sourceRepo: data.source_repo as string,
      status: data.status as ImportJobState["status"],
      totalItems: data.total_items as number,
      processedItems: data.processed_items as number,
      uploadedItems: 0,
      skippedDuplicates: data.skipped_items as number,
      quarantinedItems: 0,
      failedItems: data.failed_items as number,
      cursorState: (data.cursor_state as { nextIndex: number }) ?? { nextIndex: 0 },
      createdAt: data.created_at as string,
    };
  }

  async getJob(jobId: string): Promise<ImportJobState | null> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("import_jobs")
      .select("*")
      .eq("id", jobId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch import job: ${error.message}`);
    if (!data) return null;

    return {
      id: data.id as string,
      adapter: data.adapter as string,
      sourceRepo: data.source_repo as string,
      status: data.status as ImportJobState["status"],
      totalItems: data.total_items as number,
      processedItems: data.processed_items as number,
      uploadedItems: 0,
      skippedDuplicates: data.skipped_items as number,
      quarantinedItems: 0,
      failedItems: data.failed_items as number,
      cursorState: (data.cursor_state as { nextIndex: number }) ?? { nextIndex: 0 },
      errorLog: (data.error_log as string | null) ?? undefined,
      startedAt: (data.started_at as string | null) ?? undefined,
      completedAt: (data.completed_at as string | null) ?? undefined,
      createdAt: data.created_at as string,
    };
  }

  async updateJob(
    jobId: string,
    patch: Partial<ImportJobState>,
  ): Promise<ImportJobState> {
    const supabase = createSupabaseAdminClient();
    const payload: Record<string, unknown> = {};
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.totalItems !== undefined) payload.total_items = patch.totalItems;
    if (patch.processedItems !== undefined)
      payload.processed_items = patch.processedItems;
    if (patch.skippedDuplicates !== undefined)
      payload.skipped_items = patch.skippedDuplicates;
    if (patch.failedItems !== undefined) payload.failed_items = patch.failedItems;
    if (patch.cursorState !== undefined) payload.cursor_state = patch.cursorState;
    if (patch.errorLog !== undefined) payload.error_log = patch.errorLog;
    if (patch.startedAt !== undefined) payload.started_at = patch.startedAt;
    if (patch.completedAt !== undefined) payload.completed_at = patch.completedAt;

    const { error } = await supabase.from("import_jobs").update(payload).eq("id", jobId);
    if (error) throw new Error(`Failed to update import job: ${error.message}`);

    const refreshed = await this.getJob(jobId);
    if (!refreshed) throw new Error(`Import job disappeared: ${jobId}`);
    return refreshed;
  }

  async appendLog(entry: ImportLogEntry): Promise<void> {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("import_logs").insert({
      job_id: entry.jobId,
      level: entry.level,
      message: entry.message,
      context: entry.context ?? {},
    });
    if (error) throw new Error(`Failed to insert import log: ${error.message}`);
  }

  async hasChecksum(checksum: string): Promise<boolean> {
    const supabase = createSupabaseAdminClient();
    const { count, error } = await supabase
      .from("icons")
      .select("id", { count: "exact", head: true })
      .eq("content_hash", checksum);
    if (error) throw new Error(`Checksum lookup failed: ${error.message}`);
    return (count ?? 0) > 0;
  }

  async upsertNormalizedAsset(asset: NormalizedAssetRecord): Promise<void> {
    const supabase = createSupabaseAdminClient();

    const { data: licenseRow } = await supabase
      .from("licenses")
      .upsert(
        {
          spdx_id: asset.license,
          name: asset.license,
          url: asset.licenseUrl ?? null,
          attribution_required: asset.attributionRequired,
          redistribution_allowed: asset.redistributionAllowed,
        },
        { onConflict: "spdx_id" },
      )
      .select("id")
      .single();

    const { data: collectionRow, error: colErr } = await supabase
      .from("collections")
      .upsert(
        {
          slug: asset.collection,
          name: asset.collectionName,
          dimension: asset.dimension,
          source_repo: asset.sourceRepository,
          source_url: asset.originalUrl,
          license_id: licenseRow?.id ?? null,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();

    if (colErr || !collectionRow) {
      throw new Error(`Failed to upsert collection: ${colErr?.message}`);
    }

    const { data: iconRow, error: iconErr } = await supabase
      .from("icons")
      .upsert(
        {
          slug: `${asset.collection}-${asset.slug}`,
          name: asset.name,
          alt_names: asset.tags,
          description: asset.description,
          dimension: asset.dimension,
          style: asset.style,
          collection_id: collectionRow.id,
          license_id: licenseRow?.id ?? null,
          available_formats: asset.availableFormats,
          primary_format: asset.fileFormat,
          preview_url: asset.previewUrl,
          download_url: asset.storageUrl,
          width: asset.dimensions?.width ?? null,
          height: asset.dimensions?.height ?? null,
          file_size_bytes: asset.fileSize,
          content_hash: asset.checksum,
          source_repo: asset.sourceRepository,
          original_file_path: asset.originalFilePath,
          commit_or_version: asset.commitOrVersion,
          original_url: asset.originalUrl,
          redistribution_allowed: asset.redistributionAllowed,
          attribution_text: asset.attribution,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();

    if (iconErr || !iconRow) {
      throw new Error(`Failed to upsert icon: ${iconErr?.message}`);
    }

    await supabase.from("asset_files").upsert(
      {
        icon_id: iconRow.id,
        format: asset.fileFormat,
        mime_type:
          asset.fileFormat === "svg"
            ? "image/svg+xml"
            : asset.fileFormat === "png"
              ? "image/png"
              : "application/octet-stream",
        storage_key: asset.storageKey,
        cdn_url: asset.storageUrl,
        file_size_bytes: asset.fileSize,
        width: asset.dimensions?.width ?? null,
        height: asset.dimensions?.height ?? null,
        sha256: asset.checksum,
        is_primary: true,
      },
      { onConflict: "icon_id,format" },
    );
  }

  async quarantineAsset(record: QuarantinedAssetRecord): Promise<void> {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("quarantined_assets").insert({
      adapter: record.adapter,
      source_repo: record.sourceRepo,
      original_file_path: record.originalFilePath,
      commit_or_version: record.commitOrVersion,
      license_identifier: record.licenseIdentifier,
      license_url: record.licenseUrl ?? null,
      reason: record.reason,
      content_hash: record.checksum,
      raw_metadata: record.rawMetadata,
    });
    if (error) throw new Error(`Failed to quarantine asset: ${error.message}`);
  }
}
