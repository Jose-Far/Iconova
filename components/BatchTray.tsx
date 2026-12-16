"use client";

import { useState } from "react";
import Image from "next/image";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Loader2,
  Lock,
  Trash2,
  X,
} from "lucide-react";
import { checkPackRedistribution, getIconAttributionSnippets } from "@/lib/attribution";
import { getAllSources } from "@/lib/sources";
import { getAttributionHtml, getAttributionText, SITE_NAME, SITE_URL } from "@/lib/site";
import { useToast } from "./Toast";
import { useTray } from "./TrayProvider";

export function BatchTray() {
  const { trayIcons, removeFromTray, clearTray } = useTray();
  const { showToast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (trayIcons.length === 0) {
    return null;
  }

  const repackCheck = checkPackRedistribution(trayIcons, getAllSources());

  const handleCopyAttribution = async () => {
    const uniqueSets = new Map<string, string>();
    for (const icon of trayIcons) {
      const key = icon.set || "original";
      if (!uniqueSets.has(key)) {
        uniqueSets.set(key, getIconAttributionSnippets(icon).html);
      }
    }
    const html = Array.from(uniqueSets.values()).join("\n");
    try {
      await navigator.clipboard.writeText(html);
      showToast("Copied per-set attribution HTML snippets", "success");
    } catch {
      showToast(getAttributionText(), "info");
    }
  };

  const handleExportZip = async () => {
    if (exporting || trayIcons.length === 0 || !repackCheck.allowed) return;
    setExporting(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("icons");

      await Promise.all(
        trayIcons.map(async (icon) => {
          const response = await fetch(icon.png);
          if (!response.ok) return;
          const buffer = await response.arrayBuffer();
          folder?.file(`${icon.slug}.png`, buffer);
        }),
      );

      const seenSets = new Set<string>();
      const perSetLines: string[] = [];
      for (const icon of trayIcons) {
        const key = icon.set || "original";
        if (seenSets.has(key)) continue;
        seenSets.add(key);
        perSetLines.push(
          `- [${key}] ${icon.author ?? SITE_NAME} (${icon.license ?? "Attribution Required"}): ${getIconAttributionSnippets(icon).text}`,
        );
      }

      const attributionContent = [
        `${SITE_NAME} — Custom Batch Export (${trayIcons.length} Icons)`,
        `Website: ${SITE_URL}`,
        "",
        "SITE ATTRIBUTION SNIPPETS:",
        `HTML:       ${getAttributionHtml()}`,
        `Plain Text: ${getAttributionText()}`,
        "",
        "PER-SET SOURCE ATTRIBUTION:",
        ...perSetLines,
        "",
        "INCLUDED ICONS:",
        ...trayIcons.map(
          (icon) => `- ${icon.name} (${icon.slug}.png) [${icon.set ?? "original"}]`,
        ),
      ].join("\n");

      zip.file("ATTRIBUTION-AND-LICENSE.txt", attributionContent);

      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `iconova-tray-${trayIcons.length}-icons.zip`);
      showToast(
        `Exported ${trayIcons.length} ${SITE_NAME} icons + per-set attribution into ZIP!`,
        "success",
      );
    } catch {
      showToast("Failed to export batch ZIP", "info");
    } finally {
      setExporting(false);
    }
  };

  return (
    <aside
      aria-label="Batch download tray"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-4xl rounded-2xl border border-neutral-200/90 bg-white/95 shadow-2xl shadow-black/15 backdrop-blur-xl md:inset-x-6 md:bottom-5 dark:border-white/15 dark:bg-[#141414]/95 dark:shadow-black/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-[#121212] dark:text-white">Tray</span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
            {trayIcons.length}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand tray items" : "Collapse tray items"}
            className="rounded-lg p-1 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            {collapsed ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAttribution}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 transition hover:border-neutral-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-white/25"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Copy Attribution</span>
          </button>

          <button
            type="button"
            onClick={handleExportZip}
            disabled={exporting || !repackCheck.allowed}
            title={
              !repackCheck.allowed
                ? `ZIP disabled for ${repackCheck.blockedSets.join(", ")}`
                : undefined
            }
            data-cursor="download"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {!repackCheck.allowed ? (
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            ) : exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {!repackCheck.allowed
                ? "ZIP Disabled"
                : exporting
                  ? "Exporting..."
                  : "Export ZIP"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearTray();
              showToast("Cleared batch tray", "info");
            }}
            aria-label="Clear batch tray"
            title="Clear tray"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-200 text-neutral-500 transition hover:border-rose-400/60 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:text-neutral-400 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-neutral-200/80 px-4 py-2.5 dark:border-white/10">
          {trayIcons.map((icon) => (
            <div
              key={icon.slug}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 py-1 pr-1.5 pl-2 text-xs font-medium text-neutral-800 dark:border-white/10 dark:bg-[#1B1B1B] dark:text-neutral-200"
            >
              <Image
                src={icon.preview}
                alt=""
                width={20}
                height={20}
                className="h-5 w-5 object-contain"
              />
              <span>{icon.name}</span>
              <button
                type="button"
                onClick={() => removeFromTray(icon.slug)}
                aria-label={`Remove ${icon.name} from tray`}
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
