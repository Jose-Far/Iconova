"use client";

import { useState } from "react";
import Image from "next/image";
import { saveAs } from "file-saver";
import { Download, Loader2, Palette, Sparkles } from "lucide-react";
import { useToast } from "./Toast";

const PALETTE_SWATCHES: Record<string, { label: string; hex: string }> = {
  cobalt: { label: "Cobalt", hex: "#2563EB" },
  cyan: { label: "Cyan", hex: "#06B6D4" },
  gold: { label: "Gold", hex: "#F59E0B" },
  holo: { label: "Holo", hex: "#9F7AEA" },
  pink: { label: "Pink", hex: "#EC4899" },
  rosegold: { label: "Rose Gold", hex: "#F43F5E" },
  silver: { label: "Silver", hex: "#94A3B8" },
  violet: { label: "Violet", hex: "#7C3AED" },
};

interface IconsoukPaletteViewerProps {
  slug: string;
  name: string;
  defaultPalette: string;
  defaultPngUrl: string;
  svgPalettes: Record<string, string>;
}

export function IconsoukPaletteViewer({
  slug,
  name,
  defaultPalette,
  defaultPngUrl,
  svgPalettes,
}: IconsoukPaletteViewerProps) {
  const paletteKeys = Object.keys(svgPalettes);
  const [activePalette, setActivePalette] = useState(
    svgPalettes[defaultPalette] ? defaultPalette : paletteKeys[0] || "cobalt",
  );
  const [backdrop, setBackdrop] = useState<"glow" | "dark" | "light" | "checker">("glow");
  const [exportingSvg, setExportingSvg] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const { showToast } = useToast();

  const activeSvgUrl = svgPalettes[activePalette] ?? "";
  const isDefaultPalette = activePalette === defaultPalette;

  const backdropClass: Record<typeof backdrop, string> = {
    glow: "bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.2),rgba(59,130,246,0.08)_55%,transparent_85%)] bg-slate-100/80 dark:bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.28),rgba(59,130,246,0.1)_58%,rgba(15,23,42,0.7)_92%)] dark:bg-slate-900/70",
    dark: "bg-[#0B0B0F]",
    light: "bg-white",
    checker: "bg-checkerboard bg-neutral-100 dark:bg-neutral-900",
  };

  const handleDownloadSvg = async () => {
    if (!activeSvgUrl || exportingSvg) return;
    setExportingSvg(true);
    try {
      const res = await fetch(activeSvgUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const fileName = `${slug}-${activePalette}.svg`;
      saveAs(blob, fileName);
      showToast(`Downloaded ${fileName} (CC BY 4.0 — attribute Novissium)`, "success");
    } catch {
      showToast(`Failed to download ${activePalette} SVG`, "info");
    } finally {
      setExportingSvg(false);
    }
  };

  const handleDownloadPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      if (isDefaultPalette && defaultPngUrl) {
        const res = await fetch(defaultPngUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        saveAs(blob, `${slug}-${activePalette}.png`);
        showToast(`Downloaded pre-rendered 1000×1000 ${slug}.png`, "success");
        return;
      }

      if (!activeSvgUrl) throw new Error("Missing SVG URL");
      const svgRes = await fetch(activeSvgUrl);
      if (!svgRes.ok) throw new Error(`HTTP ${svgRes.status}`);
      const svgText = await svgRes.text();

      const size = 1000;
      const svgBlob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(svgBlob);

      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new window.Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Could not decode SVG in browser canvas"));
          el.src = blobUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D context unavailable");
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);

        const pngBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Canvas PNG encoding failed"))),
            "image/png",
          );
        });

        saveAs(pngBlob, `${slug}-${activePalette}-1000px.png`);
        showToast(
          `Rendered & downloaded ${activePalette} 1000×1000 PNG via browser canvas`,
          "success",
        );
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    } catch {
      showToast(`Could not generate ${activePalette} PNG`, "info");
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-300">
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          <span>8 Live SVG Palettes</span>
        </span>

        <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-0.5 text-[11px] font-medium dark:border-white/12 dark:bg-[#141414]">
          {(["glow", "dark", "light", "checker"] as const).map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setBackdrop(bg)}
              className={`rounded-lg px-2.5 py-1 capitalize transition ${
                backdrop === bg
                  ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {/* Live SVG Preview Stage */}
      <div
        className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-slate-200/90 p-10 shadow-sm sm:p-14 dark:border-slate-800 ${backdropClass[backdrop]}`}
      >
        {activeSvgUrl && (
          <Image
            src={activeSvgUrl}
            alt={`${name} icon (${PALETTE_SWATCHES[activePalette]?.label ?? activePalette} palette)`}
            width={360}
            height={360}
            unoptimized
            priority
            className="h-full w-full max-w-[360px] object-contain drop-shadow-xl transition-transform duration-200"
          />
        )}
        <span className="absolute right-3 bottom-3 rounded-lg border border-neutral-200/80 bg-white/85 px-2.5 py-1 font-mono text-[11px] font-medium text-neutral-700 backdrop-blur-xs dark:border-white/12 dark:bg-black/60 dark:text-neutral-200">
          Palette: {PALETTE_SWATCHES[activePalette]?.label ?? activePalette} · Vector SVG
        </span>
      </div>

      {/* 8-Palette Switcher */}
      <div className="glass-panel rounded-2xl border border-neutral-200/90 p-4 shadow-xs dark:border-white/10">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#121212] dark:text-white">
            Switch Color Palette
          </span>
          <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
            {isDefaultPalette ? "Pre-rasterized PNG ready" : "Browser Canvas PNG export"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {paletteKeys.map((key) => {
            const meta = PALETTE_SWATCHES[key] ?? { label: key, hex: "#8B5CF6" };
            const selected = activePalette === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActivePalette(key)}
                aria-pressed={selected}
                className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  selected
                    ? "border-violet-500 bg-violet-500/10 text-violet-700 ring-1 ring-violet-500/30 dark:text-violet-300"
                    : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300"
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-black/10 shadow-xs"
                  style={{ backgroundColor: meta.hex }}
                  aria-hidden="true"
                />
                <span className="truncate">{meta.label}</span>
              </button>
            );
          })}
        </div>

        {/* Palette Download Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSvg}
            disabled={exportingSvg || !activeSvgUrl}
            data-cursor="download"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-violet-600/20 transition hover:from-violet-500 hover:to-blue-500 disabled:opacity-60"
          >
            {exportingSvg ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Download {PALETTE_SWATCHES[activePalette]?.label ?? activePalette} SVG</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng}
            data-cursor="download"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 shadow-xs transition hover:border-violet-400/60 hover:text-violet-700 disabled:opacity-60 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
          >
            {exportingPng ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {exportingPng
                ? "Rendering 1000px PNG..."
                : `Download ${PALETTE_SWATCHES[activePalette]?.label ?? activePalette} PNG (1000px)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
