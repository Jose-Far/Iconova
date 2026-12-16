"use client";

import { useState } from "react";
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  Layers,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type { BulkExportFormat } from "@/lib/export/export-jobs";
import { useBulk2DStore } from "@/lib/stores/bulk-2d-store";
import { useToast } from "./Toast";

interface ExportJobStatus {
  jobId: string;
  status: "queued" | "processing" | "ready" | "failed";
  processed: number;
  total: number;
  fileName: string;
  downloadUrl: string | null;
  error?: string;
}

export function Bulk2DTray() {
  const { selected, removeIcon, clearAll } = useBulk2DStore();
  const { showToast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [format, setFormat] = useState<BulkExportFormat>("svg");
  const [size, setSize] = useState(512);
  const [jobStatus, setJobStatus] = useState<ExportJobStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (selected.length === 0) {
    return null;
  }

  const handleStartExport = async (overrideFormat?: BulkExportFormat) => {
    const targetFormat = overrideFormat ?? format;
    if (submitting || selected.length === 0) return;

    setSubmitting(true);
    setJobStatus(null);
    try {
      const res = await fetch("/api/export/zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slugs: selected.map((item) => item.slug),
          format: targetFormat,
          width: size,
          height: size,
          includeCredits: true,
        }),
      });

      const data = (await res.json()) as ExportJobStatus & { error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Failed to create export archive", "info");
        setSubmitting(false);
        return;
      }

      let current: ExportJobStatus = data;
      setJobStatus(current);

      while (current.status === "queued" || current.status === "processing") {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        const poll = await fetch(`/api/export/jobs/${current.jobId}`);
        current = (await poll.json()) as ExportJobStatus;
        setJobStatus(current);
      }

      if (current.status === "ready" && current.downloadUrl) {
        const link = document.createElement("a");
        link.href = current.downloadUrl;
        link.download = current.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast(
          `Exported ${current.total} icons (${targetFormat.toUpperCase()}) with credits!`,
          "success",
        );
      } else if (current.status === "failed") {
        showToast(current.error ?? "Bulk export job failed", "info");
      }
    } catch {
      showToast("Failed to reach server export service", "info");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      aria-label="2D Bulk Download Manager"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-5xl rounded-2xl border border-neutral-200/90 bg-white/95 shadow-2xl shadow-black/15 backdrop-blur-xl md:inset-x-6 md:bottom-5 dark:border-white/15 dark:bg-[#141414]/95 dark:shadow-black/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#121212] dark:text-white">
            2D Bulk Export
          </span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
            {selected.length}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand selected icons" : "Collapse selected icons"}
            className="rounded-lg p-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#121212] dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            {collapsed ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="bulk-2d-format" className="sr-only">
            Export format
          </label>
          <select
            id="bulk-2d-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as BulkExportFormat)}
            className="rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#121212] dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-100"
          >
            <option value="svg">SVG ZIP</option>
            <option value="png">PNG ZIP</option>
            <option value="webp">WebP ZIP</option>
            <option value="json">JSON Metadata</option>
          </select>

          {(format === "png" || format === "webp") && (
            <select
              aria-label="Raster dimension"
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#121212] dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-100"
            >
              <option value={128}>128px</option>
              <option value={256}>256px</option>
              <option value={512}>512px</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => handleStartExport("json")}
            disabled={submitting}
            title="Export JSON metadata"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-neutral-300 disabled:opacity-60 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={() => handleStartExport()}
            disabled={submitting}
            data-cursor="download"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {submitting ? "Building Archive..." : `Download ${format.toUpperCase()}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearAll();
              setJobStatus(null);
            }}
            aria-label="Clear 2D selection"
            title="Clear all"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:border-rose-400/60 hover:text-rose-600 dark:border-white/12 dark:text-neutral-400 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {jobStatus && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 bg-neutral-50/90 px-4 py-2 text-xs dark:border-white/10 dark:bg-[#101010]">
          <span className="font-mono text-neutral-600 dark:text-neutral-300">
            Job {jobStatus.jobId.slice(0, 8)}: {jobStatus.status} ({jobStatus.processed}/
            {jobStatus.total})
          </span>
          {jobStatus.downloadUrl && (
            <a
              href={jobStatus.downloadUrl}
              download={jobStatus.fileName}
              className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download {jobStatus.fileName}</span>
            </a>
          )}
        </div>
      )}

      {!collapsed && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-neutral-200/80 px-4 py-2.5 dark:border-white/10">
          {selected.map((icon) => (
            <div
              key={icon.slug}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 py-1 pr-1.5 pl-2 text-xs font-medium text-neutral-800 dark:border-white/10 dark:bg-[#1B1B1B] dark:text-neutral-200"
            >
              <span
                aria-hidden="true"
                style={{
                  WebkitMaskImage: `url("${icon.svgPath}")`,
                  maskImage: `url("${icon.svgPath}")`,
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                  WebkitMaskPosition: "center",
                  maskPosition: "center",
                  WebkitMaskSize: "contain",
                  maskSize: "contain",
                }}
                className="block h-4 w-4 bg-current"
              />
              <span>{icon.name}</span>
              <button
                type="button"
                onClick={() => removeIcon(icon.slug)}
                aria-label={`Remove ${icon.name}`}
                className="rounded-md p-0.5 text-neutral-400 transition hover:bg-neutral-200/70 hover:text-neutral-800 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
