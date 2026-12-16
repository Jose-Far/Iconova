"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Check, Copy, Plus } from "lucide-react";
import type { Icon2DItem } from "@/lib/icons-2d";
import { useBulk2DStore } from "@/lib/stores/bulk-2d-store";
import { useToast } from "./Toast";

interface VirtualizedIcon2DGridProps {
  icons: Icon2DItem[];
}

const ROW_HEIGHT = 132;
const GAP = 12;
const OVERSCAN_ROWS = 3;

function getColumnCount(width: number): number {
  if (width >= 1120) return 8;
  if (width >= 840) return 6;
  if (width >= 560) return 4;
  return 2;
}

export function VirtualizedIcon2DGrid({ icons }: VirtualizedIcon2DGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [columns, setColumns] = useState(6);
  const [visibleRange, setVisibleRange] = useState({ startRow: 0, endRow: 8 });
  const { showToast } = useToast();
  const { selected, toggleIcon } = useBulk2DStore();

  const selectedSet = useMemo(
    () => new Set(selected.map((item) => item.slug)),
    [selected],
  );

  const totalRows = Math.ceil(icons.length / columns);
  const totalHeight = Math.max(ROW_HEIGHT, totalRows * (ROW_HEIGHT + GAP) - GAP);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateColumns = () => {
      const nextCols = getColumnCount(el.clientWidth);
      setColumns(nextCols);
    };

    updateColumns();
    const observer = new ResizeObserver(updateColumns);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateWindow = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const scrolledIntoContainer = Math.max(0, -rect.top);
      const visibleBottom = Math.max(0, viewportHeight - rect.top);
      const rowStep = ROW_HEIGHT + GAP;

      const startRow = Math.max(
        0,
        Math.floor(scrolledIntoContainer / rowStep) - OVERSCAN_ROWS,
      );
      const endRow = Math.min(
        totalRows - 1,
        Math.ceil(visibleBottom / rowStep) + OVERSCAN_ROWS,
      );

      setVisibleRange((prev) =>
        prev.startRow === startRow && prev.endRow === endRow
          ? prev
          : { startRow, endRow },
      );
    };

    updateWindow();
    window.addEventListener("scroll", updateWindow, { passive: true });
    window.addEventListener("resize", updateWindow, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateWindow);
      window.removeEventListener("resize", updateWindow);
    };
  }, [totalRows]);

  const visibleItems = useMemo(() => {
    const startIdx = Math.max(0, visibleRange.startRow * columns);
    const endIdx = Math.min(icons.length, (visibleRange.endRow + 1) * columns);
    return icons.slice(startIdx, endIdx).map((icon, offset) => {
      const globalIndex = startIdx + offset;
      const row = Math.floor(globalIndex / columns);
      return { icon, row };
    });
  }, [columns, icons, visibleRange.endRow, visibleRange.startRow]);

  const topOffset = visibleRange.startRow * (ROW_HEIGHT + GAP);

  const handleQuickCopySvg = async (
    e: MouseEvent<HTMLButtonElement>,
    icon: Icon2DItem,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(icon.svgPath);
      const svg = await res.text();
      await navigator.clipboard.writeText(svg);
      showToast(`Copied ${icon.name} SVG to clipboard`, "success");
    } catch {
      showToast(`Could not copy ${icon.name} SVG`, "info");
    }
  };

  const handleToggleSelect = (e: MouseEvent<HTMLButtonElement>, icon: Icon2DItem) => {
    e.preventDefault();
    e.stopPropagation();
    const wasSelected = selectedSet.has(icon.slug);
    toggleIcon({
      slug: icon.slug,
      name: icon.name,
      set: icon.set,
      svgPath: icon.svgPath,
      license: icon.license,
    });
    showToast(
      wasSelected ? `Removed ${icon.name} from bulk export` : `Selected ${icon.name}`,
      "info",
    );
  };

  return (
    <div ref={containerRef} style={{ height: totalHeight }} className="relative w-full">
      <div
        style={{
          transform: `translateY(${topOffset}px)`,
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        }}
        className="grid gap-3"
      >
        {visibleItems.map(({ icon }) => {
          const isSelected = selectedSet.has(icon.slug);
          return (
            <div
              key={icon.slug}
              data-cursor="card"
              data-cursor-theme="emerald"
              data-cursor-fragment={icon.svgPath}
              style={{ height: ROW_HEIGHT }}
              className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-3 transition hover:shadow-md dark:bg-[#141414] ${
                isSelected
                  ? "border-violet-500 ring-1 ring-violet-500/40"
                  : "border-neutral-200/90 hover:border-violet-400/70 dark:border-white/10 dark:hover:border-violet-400/60"
              }`}
            >
              <button
                type="button"
                data-cursor="button"
                onClick={(e) => handleToggleSelect(e, icon)}
                aria-label={isSelected ? `Deselect ${icon.name}` : `Select ${icon.name}`}
                title={isSelected ? "Selected for bulk export" : "Select for bulk export"}
                className={`absolute top-2 left-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-lg border text-xs transition focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  isSelected
                    ? "border-violet-500 bg-gradient-to-r from-violet-600 to-blue-600 text-white opacity-100"
                    : "border-neutral-200 bg-white/95 text-neutral-600 opacity-0 group-hover:opacity-100 hover:text-[#121212] dark:border-white/15 dark:bg-neutral-900/95 dark:text-neutral-300 dark:hover:text-white"
                }`}
              >
                {isSelected ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Plus className="h-3 w-3" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                data-cursor="button"
                onClick={(e) => handleQuickCopySvg(e, icon)}
                aria-label={`Copy ${icon.name} SVG`}
                title="Copy SVG"
                className="absolute top-2 right-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-lg border border-neutral-200 bg-white/95 text-neutral-600 opacity-0 transition group-hover:opacity-100 hover:text-[#121212] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/15 dark:bg-neutral-900/95 dark:text-neutral-300 dark:hover:text-white"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
              </button>

              <Link
                href={`/icons-2d/${icon.slug}`}
                className="flex flex-1 flex-col items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
              >
                <div className="flex flex-1 items-center justify-center pt-1 text-[#121212] dark:text-neutral-100">
                  <span
                    aria-hidden="true"
                    style={{
                      WebkitMaskImage: `url("${icon.svgPath}")`,
                      maskImage: `url("${icon.svgPath}")`,
                      WebkitMaskRepeat: "no-repeat",
                      maskRepeat: "no-repeat",
                      WebkitMaskPosition: "center",
                      maskPosition: "center",
                      WebkitMaskSize: "contain",
                      maskSize: "contain",
                    }}
                    className="block h-8 w-8 bg-current transition-transform group-hover:scale-110"
                  />
                </div>

                <div className="w-full text-center">
                  <p
                    title={icon.name}
                    className="truncate text-xs font-semibold text-[#121212] group-hover:text-violet-600 dark:text-neutral-100 dark:group-hover:text-violet-300"
                  >
                    {icon.name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                    {icon.set}
                  </p>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
