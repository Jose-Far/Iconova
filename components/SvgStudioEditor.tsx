"use client";

import { useEffect, useMemo, useState } from "react";
import { saveAs } from "file-saver";
import { Check, Copy, Download, ImageDown, Loader2, Plus, RotateCcw } from "lucide-react";
import { CodeHighlighter } from "@/components/CodeHighlighter";
import { CopyButton } from "@/components/CopyButton";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/Toast";
import { useBulk2DStore } from "@/lib/stores/bulk-2d-store";
import { generateCodeSnippets, type ReactCodeFormat } from "@/lib/studio/react-codegen";
import {
  customizeSvg,
  DEFAULT_SVG_CUSTOMIZATION,
  type SvgCustomizationOptions,
} from "@/lib/studio/svg-editor";

interface SvgStudioEditorProps {
  slug: string;
  name: string;
  setId: string;
  setName: string;
  svgPath: string;
  initialSvg: string;
  license: string;
  sourceUrl: string;
  attributionRequired: boolean;
}

const COLOR_SWATCHES = ["#121212", "#FFFFFF", "#7C3AED", "#2563EB", "#10B981", "#F59E0B"];
const SIZE_PRESETS = [24, 64, 128, 256, 512];

export function SvgStudioEditor({
  slug,
  name,
  setId,
  setName,
  svgPath,
  initialSvg,
  license,
  sourceUrl,
  attributionRequired,
}: SvgStudioEditorProps) {
  const { theme } = useTheme();
  const { showToast } = useToast();
  const { selected, toggleIcon } = useBulk2DStore();

  const [rawSvg, setRawSvg] = useState(initialSvg);
  const [options, setOptions] = useState<SvgCustomizationOptions>(
    DEFAULT_SVG_CUSTOMIZATION,
  );
  const [stageMode, setStageMode] = useState<"auto" | "light" | "dark" | "checker">(
    "auto",
  );
  const [codeTab, setCodeTab] = useState<ReactCodeFormat>("react-tsx");
  const [exportingFormat, setExportingFormat] = useState<"png" | "webp" | null>(null);
  const [copiedSvg, setCopiedSvg] = useState(false);

  const isInBulk = selected.some((item) => item.slug === slug);

  useEffect(() => {
    if (rawSvg) return;
    let active = true;
    fetch(svgPath)
      .then((res) => res.text())
      .then((text) => {
        if (active) setRawSvg(text);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawSvg, svgPath]);

  const customizedSvg = useMemo(() => {
    if (!rawSvg) return "";
    try {
      return customizeSvg(rawSvg, options);
    } catch {
      return rawSvg;
    }
  }, [options, rawSvg]);

  const effectiveStageIsDark =
    stageMode === "dark" || (stageMode === "auto" && theme === "dark");

  const previewSvg = useMemo(() => {
    if (!customizedSvg) return "";
    if (
      options.fillColor === "original" &&
      options.strokeColor === "original" &&
      options.backgroundColor === "transparent"
    ) {
      const autoHex = effectiveStageIsDark ? "#F5F5F5" : "#121212";
      return customizedSvg.replace(/currentColor/g, autoHex);
    }
    return customizedSvg;
  }, [
    customizedSvg,
    effectiveStageIsDark,
    options.backgroundColor,
    options.fillColor,
    options.strokeColor,
  ]);

  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!previewSvg) return;
    const blob = new Blob([previewSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const id = window.requestAnimationFrame(() => setPreviewObjectUrl(url));
    return () => {
      window.cancelAnimationFrame(id);
      URL.revokeObjectURL(url);
    };
  }, [previewSvg]);

  const codeSnippets = useMemo(() => {
    if (!customizedSvg) {
      return {
        "react-tsx": "",
        "react-jsx": "",
        nextjs: "",
        "inline-svg": "",
        tailwind: "",
      };
    }
    const credit = attributionRequired
      ? `Attribution required: ${name} from ${setName} (${license}) — ${sourceUrl}`
      : `Source: ${name} from ${setName} (${license}) — ${sourceUrl}`;

    return generateCodeSnippets({
      svg: customizedSvg,
      name,
      attributionComment: credit,
    });
  }, [attributionRequired, customizedSvg, license, name, setName, sourceUrl]);

  const handleReset = () => {
    setOptions(DEFAULT_SVG_CUSTOMIZATION);
    showToast("Reset studio edits to original SVG", "info");
  };

  const handleCopySvg = async () => {
    if (!customizedSvg) return;
    try {
      await navigator.clipboard.writeText(customizedSvg);
      setCopiedSvg(true);
      showToast(`Copied customized ${name} SVG`, "success");
      window.setTimeout(() => setCopiedSvg(false), 2000);
    } catch {
      showToast("Clipboard unavailable", "info");
    }
  };

  const handleDownloadSvg = () => {
    if (!customizedSvg) return;
    const blob = new Blob([customizedSvg], {
      type: "image/svg+xml;charset=utf-8",
    });
    saveAs(blob, `${slug}-${options.width}x${options.height}.svg`);
    showToast(`Downloaded ${slug}.svg`, "success");
  };

  const handleRasterExport = async (format: "png" | "webp") => {
    if (!customizedSvg || exportingFormat) return;
    setExportingFormat(format);
    try {
      const exportSvg =
        options.fillColor === "original" && options.strokeColor === "original"
          ? customizedSvg.replace(/currentColor/g, "#121212")
          : customizedSvg;

      const res = await fetch("/api/export/raster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          svg: exportSvg,
          slug,
          format,
          width: options.width,
          height: options.height,
          backgroundColor: options.backgroundColor,
          license,
          sourceUrl,
        }),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        showToast(err.error ?? `Failed to export ${format.toUpperCase()}`, "info");
        return;
      }

      const blob = await res.blob();
      saveAs(blob, `${slug}-${options.width}x${options.height}.${format}`);
      showToast(
        `Exported ${slug}.${format} (${options.width}×${options.height})`,
        "success",
      );
    } catch {
      showToast(`Could not export ${format.toUpperCase()}`, "info");
    } finally {
      setExportingFormat(null);
    }
  };

  const stageBgClass =
    stageMode === "checker"
      ? "bg-checkerboard bg-neutral-100 dark:bg-neutral-900"
      : stageMode === "light"
        ? "bg-dot-matrix bg-white"
        : stageMode === "dark"
          ? "bg-dot-matrix bg-[#0B0B0C]"
          : "bg-dot-matrix bg-white dark:bg-[#141414]";

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Live Preview Stage & Export Actions */}
      <div className="space-y-4 lg:col-span-5">
        <div
          className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-neutral-200/90 p-8 shadow-xs dark:border-white/10 ${stageBgClass}`}
        >
          {previewObjectUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewObjectUrl}
              alt={`${name} customized SVG preview`}
              className="max-h-56 max-w-56 object-contain transition-transform duration-150"
            />
          ) : (
            <div className="h-24 w-24 animate-pulse rounded-2xl bg-neutral-200 dark:bg-white/10" />
          )}

          <div className="absolute top-3 right-3 flex gap-1 rounded-xl border border-neutral-200/80 bg-white/90 p-1 backdrop-blur-xs dark:border-white/12 dark:bg-[#0D0D0D]/85">
            {(["auto", "light", "dark", "checker"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setStageMode(m)}
                className={`rounded-lg px-2 py-1 text-[10px] font-semibold capitalize transition ${
                  stageMode === m
                    ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                    : "text-neutral-500 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <span className="absolute right-3 bottom-3 rounded-lg border border-neutral-200 bg-white/90 px-2.5 py-1 font-mono text-[11px] text-neutral-600 dark:border-white/12 dark:bg-[#0D0D0D]/80 dark:text-neutral-300">
            {options.width}×{options.height}px ·{" "}
            {options.backgroundColor === "transparent"
              ? "Transparent"
              : options.backgroundColor}
          </span>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-xs font-semibold text-white shadow-md transition hover:from-violet-500 hover:to-blue-500"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download SVG</span>
          </button>

          <button
            type="button"
            onClick={handleCopySvg}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-xs font-semibold text-[#121212] transition hover:border-neutral-300 dark:border-white/15 dark:bg-[#141414] dark:text-white"
          >
            {copiedSvg ? (
              <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copiedSvg ? "Copied!" : "Copy SVG"}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleRasterExport("png")}
            disabled={exportingFormat !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#121212] transition hover:border-violet-400/60 disabled:opacity-60 dark:border-white/15 dark:bg-[#141414] dark:text-white"
          >
            {exportingFormat === "png" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={() => handleRasterExport("webp")}
            disabled={exportingFormat !== null}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-neutral-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#121212] transition hover:border-violet-400/60 disabled:opacity-60 dark:border-white/15 dark:bg-[#141414] dark:text-white"
          >
            {exportingFormat === "webp" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>WebP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toggleIcon({ slug, name, set: setId, svgPath, license });
              showToast(
                isInBulk
                  ? `Removed ${name} from bulk tray`
                  : `Added ${name} to bulk tray`,
                "info",
              );
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
              isInBulk
                ? "border-violet-500/60 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                : "border-neutral-200 bg-white text-[#121212] hover:border-violet-400/60 dark:border-white/15 dark:bg-[#141414] dark:text-white"
            }`}
          >
            {isInBulk ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isInBulk ? "Selected" : "Bulk"}</span>
          </button>
        </div>
      </div>

      {/* Right: Studio Controls + React Code Generator */}
      <div className="space-y-6 lg:col-span-7">
        <div className="rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#141414]">
          <div className="flex items-center justify-between border-b border-neutral-200/80 pb-3 dark:border-white/10">
            <h2 className="text-sm font-bold text-[#121212] dark:text-white">
              SVG Studio Controls
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl border border-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-600 transition hover:text-[#121212] dark:border-white/12 dark:text-neutral-300 dark:hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Fill Color */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="studio-fill-color"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Fill Color
                </label>
                <button
                  type="button"
                  onClick={() => setOptions((o) => ({ ...o, fillColor: "original" }))}
                  className="font-mono text-[11px] text-violet-600 dark:text-violet-400"
                >
                  {options.fillColor === "original" ? "Original" : "Reset"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id="studio-fill-color"
                  type="color"
                  value={options.fillColor === "original" ? "#7C3AED" : options.fillColor}
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, fillColor: e.target.value }))
                  }
                  className="h-7 w-8 cursor-pointer rounded-lg border border-neutral-200 bg-transparent p-0.5 dark:border-white/15"
                />
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={`fill-${hex}`}
                    type="button"
                    aria-label={`Set fill color ${hex}`}
                    onClick={() => setOptions((o) => ({ ...o, fillColor: hex }))}
                    style={{ backgroundColor: hex }}
                    className={`h-6 w-6 rounded-full border transition ${
                      options.fillColor === hex
                        ? "scale-110 border-violet-500 ring-2 ring-violet-500/40"
                        : "border-neutral-300 dark:border-white/20"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Stroke Color */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="studio-stroke-color"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Stroke Color
                </label>
                <button
                  type="button"
                  onClick={() => setOptions((o) => ({ ...o, strokeColor: "original" }))}
                  className="font-mono text-[11px] text-violet-600 dark:text-violet-400"
                >
                  {options.strokeColor === "original" ? "Original" : "Reset"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id="studio-stroke-color"
                  type="color"
                  value={
                    options.strokeColor === "original" ? "#121212" : options.strokeColor
                  }
                  onChange={(e) =>
                    setOptions((o) => ({ ...o, strokeColor: e.target.value }))
                  }
                  className="h-7 w-8 cursor-pointer rounded-lg border border-neutral-200 bg-transparent p-0.5 dark:border-white/15"
                />
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={`stroke-${hex}`}
                    type="button"
                    aria-label={`Set stroke color ${hex}`}
                    onClick={() => setOptions((o) => ({ ...o, strokeColor: hex }))}
                    style={{ backgroundColor: hex }}
                    className={`h-6 w-6 rounded-full border transition ${
                      options.strokeColor === hex
                        ? "scale-110 border-violet-500 ring-2 ring-violet-500/40"
                        : "border-neutral-300 dark:border-white/20"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Stroke Width */}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label
                  htmlFor="studio-stroke-width"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Stroke Width
                </label>
                <span className="font-mono text-[11px] text-neutral-500">
                  {options.strokeWidth === "original"
                    ? "Original"
                    : `${options.strokeWidth}px`}
                </span>
              </div>
              <input
                id="studio-stroke-width"
                type="range"
                min={0.5}
                max={3.5}
                step={0.25}
                value={options.strokeWidth === "original" ? 1.75 : options.strokeWidth}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, strokeWidth: Number(e.target.value) }))
                }
                className="w-full accent-violet-600"
              />
            </div>

            {/* Background Color */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor="studio-bg-color"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Background
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setOptions((o) => ({ ...o, backgroundColor: "transparent" }))
                  }
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                    options.backgroundColor === "transparent"
                      ? "bg-violet-500/15 font-semibold text-violet-600 dark:text-violet-300"
                      : "text-neutral-500"
                  }`}
                >
                  Transparent
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id="studio-bg-color"
                  type="color"
                  value={
                    options.backgroundColor === "transparent"
                      ? "#FFFFFF"
                      : options.backgroundColor
                  }
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      backgroundColor: e.target.value,
                      paddingPercent: o.paddingPercent === 0 ? 15 : o.paddingPercent,
                    }))
                  }
                  className="h-7 w-8 cursor-pointer rounded-lg border border-neutral-200 bg-transparent p-0.5 dark:border-white/15"
                />
                {["#FFFFFF", "#121212", "#7C3AED", "#2563EB"].map((hex) => (
                  <button
                    key={`bg-${hex}`}
                    type="button"
                    aria-label={`Set background ${hex}`}
                    onClick={() =>
                      setOptions((o) => ({
                        ...o,
                        backgroundColor: hex,
                        paddingPercent: o.paddingPercent === 0 ? 15 : o.paddingPercent,
                      }))
                    }
                    style={{ backgroundColor: hex }}
                    className={`h-6 w-6 rounded-full border transition ${
                      options.backgroundColor === hex
                        ? "scale-110 border-violet-500 ring-2 ring-violet-500/40"
                        : "border-neutral-300 dark:border-white/20"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Dimensions */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Export Size (px)
              </span>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Export width"
                  type="number"
                  min={16}
                  max={2048}
                  value={options.width}
                  onChange={(e) => {
                    const val = Math.min(
                      2048,
                      Math.max(16, Number(e.target.value) || 16),
                    );
                    setOptions((o) => ({ ...o, width: val }));
                  }}
                  className="w-20 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-xs dark:border-white/12 dark:bg-[#0D0D0D]"
                />
                <span className="text-xs text-neutral-400">×</span>
                <input
                  aria-label="Export height"
                  type="number"
                  min={16}
                  max={2048}
                  value={options.height}
                  onChange={(e) => {
                    const val = Math.min(
                      2048,
                      Math.max(16, Number(e.target.value) || 16),
                    );
                    setOptions((o) => ({ ...o, height: val }));
                  }}
                  className="w-20 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-xs dark:border-white/12 dark:bg-[#0D0D0D]"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {SIZE_PRESETS.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setOptions((o) => ({ ...o, width: sz, height: sz }))}
                    className={`rounded-lg px-2 py-0.5 font-mono text-[11px] ${
                      options.width === sz && options.height === sz
                        ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                        : "border border-neutral-200 text-neutral-600 dark:border-white/10 dark:text-neutral-400"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Padding */}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label
                  htmlFor="studio-padding"
                  className="font-semibold text-neutral-700 dark:text-neutral-200"
                >
                  Canvas Padding
                </label>
                <span className="font-mono text-[11px] text-neutral-500">
                  {options.paddingPercent}%
                </span>
              </div>
              <input
                id="studio-padding"
                type="range"
                min={0}
                max={30}
                step={5}
                value={options.paddingPercent}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, paddingPercent: Number(e.target.value) }))
                }
                className="w-full accent-violet-600"
              />
            </div>
          </div>
        </div>

        {/* React & Framework Code Generator */}
        <div className="rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#141414]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Code generator format"
              className="inline-flex flex-wrap gap-1 rounded-2xl border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-[#0D0D0D]"
            >
              {(
                [
                  { id: "react-tsx", label: "React TSX" },
                  { id: "react-jsx", label: "React JSX" },
                  { id: "nextjs", label: "Next.js" },
                  { id: "tailwind", label: "Tailwind" },
                  { id: "inline-svg", label: "Inline SVG" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={codeTab === tab.id}
                  onClick={() => setCodeTab(tab.id)}
                  className={`rounded-xl px-2.5 py-1 text-xs font-semibold transition ${
                    codeTab === tab.id
                      ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                      : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <CopyButton
              text={codeSnippets[codeTab]}
              label="Copy Code"
              toastMessage={`Copied ${codeTab} component`}
            />
          </div>

          <CodeHighlighter code={codeSnippets[codeTab]} />
        </div>
      </div>
    </div>
  );
}
