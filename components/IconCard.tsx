"use client";

import type { MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Plus } from "lucide-react";
import { getIconAltText, type IconItem } from "@/lib/icons";
import { CATEGORIES, getAttributionHtml } from "@/lib/site";
import { useToast } from "./Toast";
import { useTray } from "./TrayProvider";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iIzFlMWIyZSIgZmlsbC1vcGFjaXR5PSIwLjE1Ii8+PC9zdmc+";

interface IconCardProps {
  icon: IconItem;
  priority?: boolean;
}

export function IconCard({ icon, priority = false }: IconCardProps) {
  const { isInTray, toggleTray, openInspector } = useTray();
  const { showToast } = useToast();
  const inTray = isInTray(icon.slug);
  const categoryName = CATEGORIES[icon.category]?.name ?? icon.category;

  const handleToggleTray = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    toggleTray(icon.slug);
    showToast(
      inTray ? `Removed ${icon.name} from tray` : `Added ${icon.name} to batch tray`,
      "info",
    );
  };

  const handleQuickCopy = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const snippet = getAttributionHtml();
    try {
      await navigator.clipboard.writeText(snippet);
      showToast(`Copied attribution snippet for ${icon.name}`, "success");
    } catch {
      showToast(`Inspect ${icon.name} to copy attribution`, "info");
      openInspector(icon);
    }
  };

  return (
    <div
      className={`group relative flex flex-col rounded-2xl border bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:bg-[#141414] ${
        inTray
          ? "border-violet-500/70 ring-1 ring-violet-500/30 dark:border-violet-400/70"
          : "border-neutral-200/90 hover:border-neutral-400/80 dark:border-white/10 dark:hover:border-violet-400/50"
      }`}
    >
      {/* Top-corner hover/selection micro actions */}
      <button
        type="button"
        onClick={handleToggleTray}
        aria-label={
          inTray
            ? `Remove ${icon.name} from batch tray`
            : `Add ${icon.name} to batch tray`
        }
        title={inTray ? "In batch tray" : "Add to batch tray"}
        className={`absolute top-2.5 left-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
          inTray
            ? "border-violet-500 bg-gradient-to-r from-violet-600 to-blue-600 text-white opacity-100 shadow-xs"
            : "border-neutral-200 bg-white/95 text-neutral-700 opacity-0 shadow-xs group-hover:opacity-100 hover:border-neutral-300 hover:text-[#121212] dark:border-white/15 dark:bg-neutral-900/95 dark:text-neutral-200 dark:hover:text-white"
        }`}
      >
        {inTray ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        onClick={handleQuickCopy}
        aria-label={`Copy attribution snippet for ${icon.name}`}
        title="Copy attribution snippet"
        className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 bg-white/95 text-neutral-700 opacity-0 shadow-xs transition group-hover:opacity-100 hover:border-neutral-300 hover:text-[#121212] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/15 dark:bg-neutral-900/95 dark:text-neutral-200 dark:hover:text-white"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {/* Main tile opens Quick Inspector Modal */}
      <button
        type="button"
        onClick={() => openInspector(icon)}
        aria-label={`Inspect ${icon.name} 3D icon`}
        className="relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.14),rgba(59,130,246,0.05)_58%,transparent_84%)] bg-neutral-100/80 p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:bg-[radial-gradient(circle_at_50%_35%,rgba(139,92,246,0.22),rgba(59,130,246,0.07)_58%,rgba(13,13,13,0.4)_90%)] dark:bg-[#0E0E0E]"
      >
        <Image
          src={icon.preview}
          alt={getIconAltText(icon.name)}
          width={500}
          height={500}
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 210px"
          loading={priority ? "eager" : "lazy"}
          priority={priority}
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className="h-full w-full object-contain transition duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </button>

      <div className="mt-2.5 flex items-center justify-between gap-1.5 px-0.5">
        <div className="min-w-0">
          <Link
            href={`/icons/${icon.slug}`}
            className="inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-[#121212] transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 sm:text-sm dark:text-neutral-100 dark:hover:text-violet-300"
          >
            <span className="truncate">{icon.name}</span>
          </Link>
          <p className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
            {categoryName}
          </p>
        </div>
        <Link
          href={`/icons/${icon.slug}`}
          aria-label={`Open ${icon.name} detail page`}
          title={`Open ${icon.name} page`}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-neutral-200/80 text-neutral-500 transition hover:border-violet-400/60 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/10 dark:text-neutral-400 dark:hover:text-violet-300"
        >
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
