"use client";

import type { CategoryInfo } from "@/lib/site";

interface CategoryFilterProps {
  categories: Array<CategoryInfo & { count: number }>;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  totalCount: number;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  totalCount,
}: CategoryFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter icons by category"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      <button
        type="button"
        onClick={() => onSelectCategory("all")}
        aria-pressed={selectedCategory === "all"}
        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
          selectedCategory === "all"
            ? "bg-[#121212] text-white shadow-xs dark:bg-white dark:text-[#121212]"
            : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:text-[#121212] dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-white/25 dark:hover:text-white"
        }`}
      >
        All ({totalCount})
      </button>

      {categories.map((cat) => {
        const active = selectedCategory === cat.slug;
        return (
          <button
            key={cat.slug}
            type="button"
            onClick={() => onSelectCategory(cat.slug)}
            aria-pressed={active}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              active
                ? "bg-[#121212] text-white shadow-xs dark:bg-white dark:text-[#121212]"
                : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:text-[#121212] dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-white/25 dark:hover:text-white"
            }`}
          >
            {cat.name} ({cat.count})
          </button>
        );
      })}
    </div>
  );
}
