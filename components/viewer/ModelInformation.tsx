"use client";

import { Box, Info } from "lucide-react";
import { formatFileSize } from "@/lib/viewer/model-metadata";
import type { ExtractedModelMetadata, ModelAssetInfo } from "@/lib/viewer/viewer-types";

interface ModelInformationProps {
  asset: ModelAssetInfo;
  metadata: ExtractedModelMetadata | null;
}

export function ModelInformation({ asset, metadata }: ModelInformationProps) {
  const formatLabel = (metadata?.format ?? asset.format).toUpperCase();
  const fileSizeLabel = formatFileSize(metadata?.fileSizeBytes ?? asset.fileSizeBytes);
  const boundingBoxLabel = metadata
    ? `${metadata.boundingBox.width} × ${metadata.boundingBox.height} × ${metadata.boundingBox.depth}`
    : "Not available";

  const rows: Array<{ label: string; value: string }> = [
    { label: "Asset Name", value: asset.name || "Not available" },
    { label: "File Format", value: formatLabel },
    { label: "File Size", value: fileSizeLabel },
    { label: "Bounding Box (W×H×D)", value: boundingBoxLabel },
    {
      label: "Triangles",
      value: metadata ? metadata.triangleCount.toLocaleString() : "Not available",
    },
    {
      label: "Vertices",
      value: metadata ? metadata.vertexCount.toLocaleString() : "Not available",
    },
    {
      label: "Materials",
      value: metadata ? String(metadata.materialCount) : "Not available",
    },
    {
      label: "Meshes",
      value: metadata ? String(metadata.meshCount) : "Not available",
    },
    {
      label: "Animations",
      value: metadata ? String(metadata.animationCount) : "Not available",
    },
    {
      label: "Author / Creator",
      value: asset.author?.trim() ? asset.author : "Not available",
    },
    {
      label: "Source Repository",
      value: asset.sourceRepo?.trim() ? asset.sourceRepo : "Not available",
    },
    {
      label: "License",
      value: asset.license?.trim() ? asset.license : "Not available",
    },
    {
      label: "Attribution",
      value:
        asset.attributionRequired === true
          ? asset.attributionText?.trim() || "Attribution required"
          : asset.attributionRequired === false
            ? "Optional / Not required"
            : "Not available",
    },
  ];

  return (
    <section
      aria-label="3D model technical metadata"
      className="rounded-2xl border border-neutral-200/90 bg-white/90 p-4 dark:border-white/10 dark:bg-[#141414]/90"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-2.5 dark:border-white/10">
        <h2 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
          <Box className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
          Model Information
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-neutral-600 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300">
          <Info className="h-3 w-3" aria-hidden="true" />
          {formatLabel}
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-2 border-b border-neutral-100 pb-1.5 text-xs last:border-b-0 dark:border-white/5"
          >
            <dt className="shrink-0 text-neutral-500 dark:text-neutral-400">
              {row.label}
            </dt>
            <dd
              className="truncate text-right font-medium text-neutral-900 dark:text-neutral-100"
              title={row.value}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
