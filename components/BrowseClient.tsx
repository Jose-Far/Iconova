"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownAZ, Box, Clock } from "lucide-react";
import type { IconItem } from "@/lib/icons";
import { createIconSearch, searchIcons } from "@/lib/search";
import type { CategoryInfo } from "@/lib/site";
import { AttributionBox } from "./AttributionBox";
import { CategoryFilter } from "./CategoryFilter";
import { DownloadPackButton } from "./DownloadPackButton";
import { EmptyState } from "./EmptyState";
import { IconGrid } from "./IconGrid";
import { SearchBar } from "./SearchBar";
import { SkeletonCard } from "./SkeletonCard";

type SortOption = "newest" | "az";
type FormatFilter = "all" | "glb" | "png";

interface BrowseClientProps {
  icons: IconItem[];
  categories: Array<CategoryInfo & { count: number }>;
}

export function BrowseClient({ icons, categories }: BrowseClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const initialQuery = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("category") ?? "all";
  const initialSort: SortOption = searchParams.get("sort") === "az" ? "az" : "newest";
  const formatParam = searchParams.get("format");
  const initialFormat: FormatFilter =
    formatParam === "glb" || formatParam === "png" ? formatParam : "all";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(initialFormat);
  const [searchReady, setSearchReady] = useState(false);

  const fuse = useMemo(() => createIconSearch(icons), [icons]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setSearchReady(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (query.trim()) nextParams.set("q", query.trim());
    if (category !== "all") nextParams.set("category", category);
    if (sortBy !== "newest") nextParams.set("sort", sortBy);
    if (formatFilter !== "all") nextParams.set("format", formatFilter);

    const nextQuery = nextParams.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
        scroll: false,
      });
    }
  }, [category, formatFilter, pathname, query, router, searchParams, sortBy]);

  const filteredIcons = useMemo(() => {
    const searched = searchIcons(fuse, icons, query);
    const byCategory =
      category === "all"
        ? searched
        : searched.filter((item) => item.category === category);
    const byFormat =
      formatFilter === "all"
        ? byCategory
        : formatFilter === "glb"
          ? byCategory.filter((item) => Boolean(item.modelUrl))
          : byCategory.filter((item) => Boolean(item.png));

    if (sortBy === "az") {
      return [...byFormat].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...byFormat].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [category, formatFilter, fuse, icons, query, sortBy]);

  const handleReset = () => {
    setQuery("");
    setCategory("all");
    setSortBy("newest");
    setFormatFilter("all");
  };

  const packName =
    category === "all" ? "claydrop-all-icons" : `claydrop-${category}-icons`;

  return (
    <div className="space-y-6">
      <div className="sticky top-16 z-30 -mx-4 border-y border-neutral-200/80 bg-[#F5F5F5]/90 px-4 py-4 backdrop-blur-lg sm:mx-0 sm:rounded-3xl sm:border sm:px-5 dark:border-white/10 dark:bg-[#0D0D0D]/90">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBar value={query} onChange={setQuery} />

          <div className="flex items-center gap-2.5">
            <label htmlFor="filter-format" className="sr-only">
              Filter by 3D format
            </label>
            <div className="relative">
              <Box
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <select
                id="filter-format"
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as FormatFilter)}
                className="rounded-2xl border border-neutral-200 bg-white py-3 pr-8 pl-9 text-sm font-medium text-[#121212] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-100"
              >
                <option value="all">All Formats</option>
                <option value="glb">Interactive GLB</option>
                <option value="png">2000px PNG</option>
              </select>
            </div>

            <label htmlFor="sort-icons" className="sr-only">
              Sort icons
            </label>
            <div className="relative">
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
                id="sort-icons"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-2xl border border-neutral-200 bg-white py-3 pr-8 pl-9 text-sm font-medium text-[#121212] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-100"
              >
                <option value="newest">Newest</option>
                <option value="az">A–Z</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <CategoryFilter
            categories={categories}
            selectedCategory={category}
            onSelectCategory={setCategory}
            totalCount={icons.length}
          />

          <p className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
            Showing{" "}
            <span className="font-semibold text-[#121212] dark:text-white">
              {filteredIcons.length}
            </span>{" "}
            {filteredIcons.length === 1 ? "icon" : "icons"}
          </p>
        </div>
      </div>

      {!searchReady ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
          {Array.from({ length: 12 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : filteredIcons.length > 0 ? (
        <IconGrid icons={filteredIcons} priorityCount={6} />
      ) : (
        <EmptyState query={query} onReset={handleReset} />
      )}

      {filteredIcons.length > 0 && (
        <div className="mt-8 rounded-3xl border border-neutral-200/90 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#141414]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#121212] dark:text-white">
                Download {category === "all" ? "Filtered" : category} Icons as ZIP
              </h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Includes {filteredIcons.length} transparent 2000×2000 PNG{" "}
                {filteredIcons.length === 1 ? "file" : "files"} plus attribution notes.
              </p>
            </div>
            <DownloadPackButton
              icons={filteredIcons}
              packFileName={packName}
              label={`Download all (${filteredIcons.length} PNGs ZIP)`}
            />
          </div>
          <div className="mt-4">
            <AttributionBox compact title="Copy Attribution Before You Ship" />
          </div>
        </div>
      )}
    </div>
  );
}
