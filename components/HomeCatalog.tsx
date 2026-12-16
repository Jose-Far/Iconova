"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownAZ, ArrowRight, Clock } from "lucide-react";
import type { IconItem } from "@/lib/icons";
import { useScrollReveal } from "@/lib/motion/hooks";
import { createIconSearch, searchIcons } from "@/lib/search";
import type { CategoryInfo } from "@/lib/site";
import { AttributionBox } from "./AttributionBox";
import { CategoryFilter } from "./CategoryFilter";
import { DownloadPackButton } from "./DownloadPackButton";
import { EmptyState } from "./EmptyState";
import { IconGrid } from "./IconGrid";
import { SearchBar } from "./SearchBar";

type SortOption = "newest" | "az";

interface HomeCatalogProps {
  icons: IconItem[];
  categories: Array<CategoryInfo & { count: number }>;
}

export function HomeCatalog({ icons, categories }: HomeCatalogProps) {
  const sectionRef = useRef<HTMLElement>(null);
  useScrollReveal(sectionRef, { variant: "rise", start: "top 85%" });

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  const fuse = useMemo(() => createIconSearch(icons), [icons]);

  const filteredIcons = useMemo(() => {
    const searched = searchIcons(fuse, icons, query);
    const byCategory =
      category === "all"
        ? searched
        : searched.filter((item) => item.category === category);

    if (sortBy === "az") {
      return [...byCategory].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...byCategory].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [category, fuse, icons, query, sortBy]);

  const handleReset = () => {
    setQuery("");
    setCategory("all");
    setSortBy("newest");
  };

  return (
    <section
      ref={sectionRef}
      id="icon-catalog"
      data-cursor-theme="violet"
      aria-labelledby="catalog-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2
              id="catalog-heading"
              className="text-2xl font-extrabold tracking-tight text-[#121212] sm:text-3xl dark:text-white"
            >
              Curated Design Assets
            </h2>
            <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-neutral-600 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
              GROWING COLLECTION
            </span>
          </div>
          <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
            Click any icon to preview &amp; copy snippets, or hover and press{" "}
            <kbd className="rounded border border-neutral-300 px-1.5 py-0.5 font-mono text-[11px] dark:border-white/15">
              +
            </kbd>{" "}
            to add it to your Batch Tray.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto lg:min-w-[440px]">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search curated 3D assets by name, tag, or category..."
          />

          <div className="relative">
            <label htmlFor="home-sort-icons" className="sr-only">
              Sort icons
            </label>
            {sortBy === "newest" ? (
              <Clock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
            ) : (
              <ArrowDownAZ
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
            )}
            <select
              id="home-sort-icons"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-2xl border border-neutral-200 bg-white py-3 pr-8 pl-9 text-sm font-medium text-[#121212] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 sm:w-auto dark:border-white/12 dark:bg-[#141414] dark:text-neutral-100"
            >
              <option value="newest">Newest</option>
              <option value="az">A–Z</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <CategoryFilter
          categories={categories}
          selectedCategory={category}
          onSelectCategory={setCategory}
          totalCount={icons.length}
        />

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
            {filteredIcons.length} {filteredIcons.length === 1 ? "icon" : "icons"}
          </span>
          <Link
            href="/icons"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
          >
            <span>Browse page</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-6">
        {filteredIcons.length > 0 ? (
          <IconGrid icons={filteredIcons} priorityCount={6} />
        ) : (
          <EmptyState query={query} onReset={handleReset} />
        )}
      </div>

      <div className="mt-10 rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#141414]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#121212] dark:text-white">
              Download the Curated 3D Asset Pack
            </h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Bundle transparent PNGs from our growing collection into a single
              ZIP archive with attribution included.
            </p>
          </div>
          <DownloadPackButton
            icons={icons}
            packFileName="iconova-3d-collection-pack"
            label="Download Collection (ZIP)"
          />
        </div>
        <div className="mt-5">
          <AttributionBox compact title="Copy Attribution Snippet" />
        </div>
      </div>
    </section>
  );
}
