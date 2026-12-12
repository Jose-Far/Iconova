"use client";

import { useState } from "react";
import Image from "next/image";
import { Box, Image as ImageIcon } from "lucide-react";
import type { ModelFormat } from "@/lib/viewer/viewer-types";
import { ModelViewer } from "./ModelViewer";

interface Detail3DStageProps {
  previewUrl: string;
  altText: string;
  name: string;
  slug: string;
  modelUrl?: string;
  modelFormat?: ModelFormat;
  modelSizeBytes?: number;
  author?: string;
  license?: string;
  attributionText: string;
}

export function Detail3DStage({
  previewUrl,
  altText,
  name,
  slug,
  modelUrl,
  modelFormat = "glb",
  modelSizeBytes,
  author,
  license,
  attributionText,
}: Detail3DStageProps) {
  const has3DModel = Boolean(modelUrl);
  const [mode, setMode] = useState<"3d" | "png">(has3DModel ? "3d" : "png");

  if (!has3DModel || !modelUrl) {
    return (
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-slate-200/90 bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.2),rgba(59,130,246,0.08)_55%,transparent_85%)] bg-slate-100/80 p-8 shadow-sm sm:p-12 dark:border-slate-800 dark:bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.28),rgba(59,130,246,0.1)_58%,rgba(15,23,42,0.7)_92%)] dark:bg-slate-900/70">
        <Image
          src={previewUrl}
          alt={altText}
          width={500}
          height={500}
          priority
          sizes="(max-width: 1024px) 90vw, 520px"
          className="h-full w-full max-w-[420px] object-contain drop-shadow-xl"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Preview mode"
          className="inline-flex rounded-2xl border border-neutral-200/90 bg-white/90 p-1 shadow-xs dark:border-white/10 dark:bg-[#141414]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "3d"}
            onClick={() => setMode("3d")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              mode === "3d"
                ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-xs"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive 3D</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "png"}
            onClick={() => setMode("png")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              mode === "png"
                ? "bg-[#121212] text-white shadow-xs dark:bg-white dark:text-[#121212]"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PNG Render</span>
          </button>
        </div>

        <span className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-violet-700 dark:text-violet-300">
          {modelFormat}
        </span>
      </div>

      {mode === "3d" ? (
        <ModelViewer
          modelUrl={modelUrl}
          asset={{
            name,
            slug,
            format: modelFormat,
            fileSizeBytes: modelSizeBytes,
            author,
            license,
            attributionRequired: true,
            attributionText,
            downloadUrl: modelUrl,
            originalUrl: modelUrl,
          }}
        />
      ) : (
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-slate-200/90 bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.2),rgba(59,130,246,0.08)_55%,transparent_85%)] bg-slate-100/80 p-8 shadow-sm sm:p-12 dark:border-slate-800 dark:bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.28),rgba(59,130,246,0.1)_58%,rgba(15,23,42,0.7)_92%)] dark:bg-slate-900/70">
          <Image
            src={previewUrl}
            alt={altText}
            width={500}
            height={500}
            priority
            sizes="(max-width: 1024px) 90vw, 520px"
            className="h-full w-full max-w-[420px] object-contain drop-shadow-xl"
          />
        </div>
      )}
    </div>
  );
}
