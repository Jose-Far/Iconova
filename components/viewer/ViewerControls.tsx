"use client";

import {
  Axis3d,
  Grid3X3,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Shapes,
} from "lucide-react";
import type { ViewerConfig } from "@/lib/viewer/viewer-types";

const BACKGROUND_SWATCHES = [
  { label: "Transparent", value: "transparent" },
  { label: "Obsidian", value: "#09090B" },
  { label: "Slate", value: "#18181B" },
  { label: "Midnight", value: "#1E1B4B" },
  { label: "Soft Gray", value: "#E4E4E7" },
  { label: "Pure White", value: "#FFFFFF" },
];

interface ViewerControlsProps {
  config: ViewerConfig;
  isFullscreen: boolean;
  onChange: (patch: Partial<ViewerConfig>) => void;
  onResetCamera: () => void;
  onToggleFullscreen: () => void;
}

export function ViewerControls({
  config,
  isFullscreen,
  onChange,
  onResetCamera,
  onToggleFullscreen,
}: ViewerControlsProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200/90 bg-white/90 p-3.5 dark:border-white/10 dark:bg-[#141414]/90">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Viewport
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera view"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-violet-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Camera</span>
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            aria-pressed={isFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-violet-300"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? "Exit" : "Fullscreen"}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange({ autoRotate: !config.autoRotate })}
          aria-pressed={config.autoRotate}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
            config.autoRotate
              ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Auto-rotate</span>
        </button>

        <button
          type="button"
          onClick={() => onChange({ showGrid: !config.showGrid })}
          aria-pressed={config.showGrid}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
            config.showGrid
              ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Grid</span>
        </button>

        <button
          type="button"
          onClick={() => onChange({ showAxes: !config.showAxes })}
          aria-pressed={config.showAxes}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
            config.showAxes
              ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
          }`}
        >
          <Axis3d className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Axes</span>
        </button>

        <button
          type="button"
          onClick={() => onChange({ wireframe: !config.wireframe })}
          aria-pressed={config.wireframe}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
            config.wireframe
              ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300"
          }`}
        >
          <Shapes className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Wireframe</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
          Backdrop
        </span>
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Canvas background color"
        >
          {BACKGROUND_SWATCHES.map((swatch) => {
            const active = config.backgroundColor === swatch.value;
            return (
              <button
                key={swatch.value}
                type="button"
                onClick={() => onChange({ backgroundColor: swatch.value })}
                aria-label={`Background ${swatch.label}`}
                aria-pressed={active}
                title={swatch.label}
                className={`h-6 w-6 rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "scale-110 border-violet-500 ring-2 ring-violet-500/40"
                    : "border-neutral-300 dark:border-white/20"
                }`}
                style={
                  swatch.value === "transparent"
                    ? {
                        backgroundImage:
                          "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
                        backgroundSize: "8px 8px",
                        backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0",
                      }
                    : { backgroundColor: swatch.value }
                }
              />
            );
          })}
          <label className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-neutral-200 px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:border-white/15 dark:text-neutral-300">
            <span>Custom</span>
            <input
              type="color"
              aria-label="Custom canvas background color"
              value={
                config.backgroundColor === "transparent"
                  ? "#111115"
                  : config.backgroundColor
              }
              onChange={(e) => onChange({ backgroundColor: e.target.value })}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
