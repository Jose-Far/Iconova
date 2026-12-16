"use client";

import { useRef, useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Archive, Lock, Loader2 } from "lucide-react";
import { checkPackRedistribution, getIconAttributionSnippets } from "@/lib/attribution";
import { getAllSources, type IconItem } from "@/lib/sources";
import { useMagneticButton } from "@/lib/motion/hooks";
import { getAttributionHtml, getAttributionText, SITE_NAME, SITE_URL } from "@/lib/site";
import { useToast } from "./Toast";

const MAX_CLIENT_ZIP_ICONS = 120;

interface DownloadPackButtonProps {
  icons: IconItem[];
  packFileName: string;
  label?: string;
  variant?: "primary" | "secondary";
}

export function DownloadPackButton({
  icons,
  packFileName,
  label = "Download all (ZIP)",
  variant = "primary",
}: DownloadPackButtonProps) {
  const [building, setBuilding] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  useMagneticButton(btnRef, { strength: 0.24, scale: 1.03 });
  const { showToast } = useToast();

  const sources = getAllSources();
  const repackCheck = checkPackRedistribution(icons, sources);
  const packBatch = icons.slice(0, MAX_CLIENT_ZIP_ICONS);
  const isTrimmed = icons.length > MAX_CLIENT_ZIP_ICONS;

  const handleDownloadPack = async () => {
    if (packBatch.length === 0 || building || !repackCheck.allowed) return;
    setBuilding(true);
    try {
      const zip = new JSZip();
      const pngFolder = zip.folder("icons");

      await Promise.all(
        packBatch.map(async (icon) => {
          const response = await fetch(icon.png);
          if (!response.ok) return;
          const buffer = await response.arrayBuffer();
          pngFolder?.file(`${icon.slug}.png`, buffer);
        }),
      );

      // Collect unique per-set source credits represented in this ZIP
      const seenSets = new Set<string>();
      const sourceLines: string[] = [];
      for (const icon of packBatch) {
        const setKey = icon.set || "original";
        if (seenSets.has(setKey)) continue;
        seenSets.add(setKey);
        const snippets = getIconAttributionSnippets(icon);
        sourceLines.push(
          `- [${setKey}] ${icon.author ?? SITE_NAME} (${icon.license ?? "Attribution Required"}): ${snippets.text}`,
        );
      }

      const attributionContent = [
        `${SITE_NAME} — Curated Design Assets & Icons (${packBatch.length} icons)`,
        `Website: ${SITE_URL}`,
        "",
        "SITE ATTRIBUTION SNIPPETS:",
        `HTML:       ${getAttributionHtml()}`,
        `Plain Text: ${getAttributionText()}`,
        "",
        "PER-SET SOURCE LICENSES & ATTRIBUTION:",
        ...sourceLines,
        "",
        "NOTE:",
        "- Respect each source set's license terms listed above (e.g. CC BY 4.0 requires visible attribution & conversion note).",
        "- Original ICONOVA assets prohibit reselling or redistributing as a standalone icon pack.",
        "",
      ].join("\n");

      zip.file("ATTRIBUTION-AND-LICENSE.txt", attributionContent);

      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `${packFileName}.zip`);
      showToast(
        isTrimmed
          ? `Packed top ${packBatch.length} icons into ${packFileName}.zip with per-set credits!`
          : `Packed ${packBatch.length} ${SITE_NAME} icons into ${packFileName}.zip — credits included!`,
        "success",
      );
    } catch {
      showToast("Could not create ZIP archive. Please try again.", "info");
    } finally {
      setBuilding(false);
    }
  };

  const baseStyles =
    variant === "primary"
      ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-600/20 hover:from-violet-500 hover:to-blue-500"
      : "border border-slate-200 bg-white text-slate-900 shadow-xs hover:border-violet-400/60 hover:text-violet-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-violet-500/60 dark:hover:text-violet-300";

  if (!repackCheck.allowed) {
    return (
      <button
        type="button"
        disabled
        title={`ZIP repackaging is disabled for ${repackCheck.blockedSets.join(", ")} per upstream license`}
        className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-sm font-semibold text-amber-800 opacity-85 dark:text-amber-200"
      >
        <Lock className="h-4 w-4" aria-hidden="true" />
        <span>ZIP Disabled (License Restriction)</span>
      </button>
    );
  }

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleDownloadPack}
      disabled={building || icons.length === 0}
      data-cursor="download"
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-60 ${baseStyles}`}
    >
      {building ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Archive className="h-4 w-4" aria-hidden="true" />
      )}
      <span>
        {building
          ? "Building ZIP..."
          : isTrimmed
            ? `Download Pack (Top ${MAX_CLIENT_ZIP_ICONS} ZIP)`
            : label}
      </span>
    </button>
  );
}
