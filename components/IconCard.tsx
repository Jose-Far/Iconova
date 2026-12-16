"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Plus } from "lucide-react";
import { getIconAttributionSnippets } from "@/lib/attribution";
import { normalizeDisplayName, type IconVariantOption } from "@/lib/catalog";
import { getIconAltText, type IconItem } from "@/lib/sources";
import { getCategoryMetadata } from "@/lib/site";
import { useToast } from "./Toast";
import { useTray } from "./TrayProvider";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iIzFlMWIyZSIgZmlsbC1vcGFjaXR5PSIwLjE1Ii8+PC9zdmc+";

interface IconCardProps {
  icon: IconItem;
  variants?: IconVariantOption[];
  displayName?: string;
  priority?: boolean;
}

export function IconCard({
  icon,
  variants,
  displayName,
  priority = false,
}: IconCardProps) {
  const { isInTray, toggleTray, openInspector } = useTray();
  const { showToast } = useToast();

  const [selectedVariantKey, setSelectedVariantKey] = useState(
    variants?.[0]?.key ?? "",
  );

  const activeVariant =
    variants?.find((v) => v.key === selectedVariantKey) ?? variants?.[0];
  const activeIcon = activeVariant?.item ?? icon;

  const cleanTitle = displayName ?? normalizeDisplayName(activeIcon.name);
  const inTray = isInTray(activeIcon.slug);
  const categoryName = getCategoryMetadata(activeIcon.category).name;
  const glowColor = activeIcon.dominantColor || "#8B5CF6";
  const hasMultipleVariants = Boolean(variants && variants.length > 1);
  const hasPaletteChoices =
    Boolean(activeIcon.availablePalettes) &&
    (activeIcon.availablePalettes?.length ?? 0) > 1;

  const handleToggleTray = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    toggleTray(activeIcon.slug);
    showToast(
      inTray
        ? `Removed ${cleanTitle} (${activeVariant?.label ?? activeIcon.style}) from tray`
        : `Added ${cleanTitle} (${activeVariant?.label ?? activeIcon.style}) to batch tray`,
      "info",
    );
  };

  const handleQuickCopy = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const snippet = getIconAttributionSnippets(
      activeIcon,
      `/icons/${activeIcon.slug}`,
    ).html;
    try {
      await navigator.clipboard.writeText(snippet);
      showToast(`Copied attribution snippet for ${cleanTitle}`, "success");
    } catch {
      showToast(`Inspect ${cleanTitle} to copy attribution`, "info");
      openInspector(activeIcon);
    }
  };

  const glowStyle: CSSProperties = {
    background: `radial-gradient(circle at 50% 42%, ${glowColor}29, transparent 74%)`,
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      className={`glass-panel group relative flex flex-col overflow-hidden rounded-2xl border p-3 transition-shadow duration-200 hover:shadow-[var(--shadow-elevated)] ${
        inTray
          ? "border-violet-500/75 ring-1 ring-violet-500/35"
          : "border-[var(--color-glass-border)] hover:border-violet-400/50"
      }`}
    >
      {/* Subtle dominantColor ambient hover aura */}
      <span
        aria-hidden="true"
        style={glowStyle}
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Top-corner hover/selection micro actions */}
      <button
        type="button"
        onClick={handleToggleTray}
        aria-label={
          inTray
            ? `Remove ${cleanTitle} from batch tray`
            : `Add ${cleanTitle} to batch tray`
        }
        title={inTray ? "In batch tray" : "Add to batch tray"}
        className={`absolute top-2.5 left-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border text-xs transition focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
          inTray
            ? "border-violet-500 bg-gradient-to-r from-violet-600 to-cyan-600 text-white opacity-100 shadow-xs"
            : "border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] opacity-0 shadow-xs group-hover:opacity-100 hover:text-[var(--color-ink)]"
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
        aria-label={`Copy attribution snippet for ${cleanTitle}`}
        title="Copy attribution snippet"
        className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] opacity-0 shadow-xs transition group-hover:opacity-100 hover:text-[var(--color-ink)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {/* Main WebP preview tile opens Quick Inspector Modal */}
      <div className="relative">
        <button
          type="button"
          onClick={() => openInspector(activeIcon)}
          aria-label={`Inspect ${cleanTitle} icon`}
          className="relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-black/[0.03] p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:bg-white/[0.03]"
        >
          <span
            aria-hidden="true"
            style={glowStyle}
            className="pointer-events-none absolute inset-2 rounded-full opacity-55 blur-xl transition-opacity duration-300 group-hover:opacity-95"
          />
          <Image
            src={activeIcon.preview}
            alt={getIconAltText(cleanTitle, activeIcon.style)}
            width={500}
            height={500}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 210px"
            loading={priority ? "eager" : "lazy"}
            priority={priority}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            className="relative z-[1] h-full w-full object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.22)] transition duration-200 group-hover:scale-105"
          />
        </button>

        {/* Inline Variant Toggle (Clay / Color) or Palette indicator */}
        {hasMultipleVariants && variants ? (
          <div
            role="group"
            aria-label={`Switch finish for ${cleanTitle}`}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel absolute right-1.5 bottom-1.5 z-10 inline-flex rounded-full border p-0.5 shadow-sm"
          >
            {variants.map((variant) => {
              const selected = variant.key === activeVariant?.key;
              return (
                <button
                  key={variant.key}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVariantKey(variant.key);
                  }}
                  aria-pressed={selected}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    selected
                      ? "bg-[#0f172a] text-white dark:bg-white dark:text-[#08090e]"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        ) : (
          hasPaletteChoices && (
            <span className="glass-panel pointer-events-none absolute right-1.5 bottom-1.5 z-10 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--color-ink-muted)]">
              {activeIcon.availablePalettes?.length} palettes
            </span>
          )
        )}
      </div>

      <div className="relative z-10 mt-2.5 flex items-center justify-between gap-1.5 px-0.5">
        <div className="min-w-0">
          <Link
            href={`/icons/${activeIcon.slug}`}
            title={cleanTitle}
            className="inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-[var(--color-ink)] transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 sm:text-sm dark:hover:text-violet-300"
          >
            <span className="truncate">{cleanTitle}</span>
          </Link>
          <p className="truncate font-mono text-[11px] text-[var(--color-ink-muted)]">
            {categoryName}
          </p>
        </div>
        <Link
          href={`/icons/${activeIcon.slug}`}
          aria-label={`Open ${cleanTitle} detail page`}
          title={`Open ${cleanTitle} (${activeVariant?.label ?? activeIcon.style})`}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-ink-muted)] transition hover:border-violet-400/60 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:hover:text-violet-300"
        >
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </motion.div>
  );
}
