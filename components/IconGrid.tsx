"use client";

import { useState } from "react";
import type { GroupedIconEntry } from "@/lib/catalog";
import type { IconItem } from "@/lib/sources";
import { IconCard } from "./IconCard";

const DEFAULT_PAGE_SIZE = 48;

interface IconGridProps {
  icons?: IconItem[];
  groups?: GroupedIconEntry[];
  priorityCount?: number;
  pageSize?: number;
}

export function IconGrid({
  icons,
  groups,
  priorityCount = 0,
  pageSize = DEFAULT_PAGE_SIZE,
}: IconGridProps) {
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const entries: GroupedIconEntry[] =
    groups ??
    (icons ?? []).map((icon) => ({
      groupId: icon.slug,
      displayName: icon.name,
      primary: icon,
      variants: [{ key: icon.style || "default", label: icon.style, item: icon }],
    }));

  const visibleEntries = entries.slice(0, visibleCount);
  const remaining = entries.length - visibleEntries.length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
        {visibleEntries.map((entry, index) => (
          <IconCard
            key={entry.groupId}
            icon={entry.primary}
            variants={entry.variants}
            displayName={entry.displayName}
            priority={index < priorityCount}
          />
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + pageSize)}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-6 py-3 text-sm font-semibold text-[var(--color-ink)] shadow-xs transition hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:hover:text-violet-300"
          >
            Load {Math.min(pageSize, remaining)} more ({remaining.toLocaleString()} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
