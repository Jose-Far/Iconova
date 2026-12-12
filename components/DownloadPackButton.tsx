"use client";

import { useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Archive, Loader2 } from "lucide-react";
import type { IconItem } from "@/lib/icons";
import { getAttributionHtml, getAttributionText, SITE_NAME, SITE_URL } from "@/lib/site";
import { useToast } from "./Toast";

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
  const { showToast } = useToast();

  const handleDownloadPack = async () => {
    if (icons.length === 0 || building) return;
    setBuilding(true);
    try {
      const zip = new JSZip();
      const pngFolder = zip.folder("icons");

      await Promise.all(
        icons.map(async (icon) => {
          const response = await fetch(icon.png);
          if (!response.ok) return;
          const buffer = await response.arrayBuffer();
          pngFolder?.file(`${icon.slug}.png`, buffer);
        }),
      );

      const attributionContent = [
        `${SITE_NAME} — Free 3D Clay Icons`,
        `Website: ${SITE_URL}`,
        "",
        "ATTRIBUTION SNIPPETS (please include one where you use these icons):",
        `HTML:       ${getAttributionHtml()}`,
        `Plain Text: ${getAttributionText()}`,
        "",
        "LICENSE SUMMARY:",
        "- Allowed: Personal & commercial use in websites, apps, slides, and social posts.",
        "- Required: Visible credit link back to " + SITE_URL,
        "- Not allowed: Reselling or redistributing these icons as your own pack or on stock marketplaces.",
        "",
      ].join("\n");

      zip.file("ATTRIBUTION-AND-LICENSE.txt", attributionContent);

      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, `${packFileName}.zip`);
      showToast(
        `Packed ${icons.length} icons into ${packFileName}.zip — credit snippet included!`,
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

  return (
    <button
      type="button"
      onClick={handleDownloadPack}
      disabled={building || icons.length === 0}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-60 ${baseStyles}`}
    >
      {building ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Archive className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{building ? "Building ZIP..." : label}</span>
    </button>
  );
}
