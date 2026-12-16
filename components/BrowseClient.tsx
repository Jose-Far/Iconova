"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownAZ, Box, Clock } from "lucide-react";
import { computeFacetedCatalog, groupIconsByVariant } from "@/lib/catalog";
import type { IconItem } from "@/lib/sources";
import { createIconSearch, searchIcons } from "@/lib/search";
import type { CategoryInfo } from "@/lib/site";
import { AttributionBox } from "./AttributionBox";
import { DownloadPackButton } from "./DownloadPackButton";
import { EmptyState } from "./EmptyState";
import { IconGrid } from "./IconGrid";
import { SearchBar } from "./SearchBar";
import { SkeletonCard } from "./SkeletonCard";
import { CatalogFilterBar, CatalogResultsContainer } from "./catalog/CatalogFilterBar";
import { FilterChipScroller } from "./catalog/FilterChipScroller";

type SortOption = "az" | "newest";
type FormatFilter = "all" | "glb" | "png" | "svg";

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
  const initialSort: SortOption =
    searchParams.get("sort") === "newest" ? "newest" : "az";
  const formatParam = searchParams.get("format");
  const initialFormat: FormatFilter =
    formatParam === "glb" || formatParam === "png" || formatParam === "svg"
      ? formatParam
      : "all";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>(initialFormat);
  const [searchReady, setSearchReady] = useState(false);

  // Group finish variants (e.g. 3dicons Clay + Color) into 1 canonical card per icon
  const groupedAll = useMemo(() => groupIconsByVariant(icons), [icons]);
  const primaryIcons = useMemo(() => groupedAll.map((g) => g.primary), [groupedAll]);
  const fuse = useMemo(() => createIconSearch(primaryIcons), [primaryIcons]);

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
    if (sortBy !== "az") nextParams.set("sort", sortBy);
    if (formatFilter !== "all") nextParams.set("format", formatFilter);

    const nextQuery = nextParams.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
        scroll: false,
      });
    }
  }, [category, formatFilter, pathname, query, router, searchParams, sortBy]);

  const matchingSlugSet = useMemo(() => {
    if (!query.trim()) return null;
    const hits = searchIcons(fuse, primaryIcons, query);
    return new Set(hits.map((item) => item.slug));
  }, [fuse, primaryIcons, query]);

  // Compute All count, category chip counts, and filtered entries from ONE base list
  const faceted = useMemo(() => {
    return computeFacetedCatalog({
      items: groupedAll,
      selectedFacet: category,
      getFacet: (group) => group.primary.category,
      matchesFilter: (group) => {
        if (matchingSlugSet && !matchingSlugSet.has(group.primary.slug)) {
          return false;
        }
        if (formatFilter === "glb") {
          return group.variants.some((v) => Boolean(v.item.modelUrl));
        }
        if (formatFilter === "svg") {
          return group.variants.some((v) => Boolean(v.item.svg));
        }
        if (formatFilter === "png") {
          return group.variants.some((v) => Boolean(v.item.png));
        }
        return true;
      },
    });
  }, [category, formatFilter, groupedAll, matchingSlugSet]);

  const sortedEntries = useMemo(() => {
    if (sortBy === "newest") {
      return [...faceted.filtered].sort(
        (a, b) =>
          new Date(b.primary.createdAt).getTime() -
          new Date(a.primary.createdAt).getTime(),
      );
    }
    return [...faceted.filtered].sort((a, b) =>
      a.displayName.localeCompare(b.displayName),
    );
  }, [faceted.filtered, sortBy]);

  const dynamicChips = useMemo(() => {
    return categories
      .map((cat) => ({
        id: cat.slug,
        label: cat.name,
        count: faceted.facetCounts[cat.slug] ?? 0,
      }))
      .filter((chip) => chip.count > 0 || chip.id === category);
  }, [categories, category, faceted.facetCounts]);

  const flatFilteredPrimaryIcons = useMemo(
    () => sortedEntries.map((entry) => entry.primary),
    [sortedEntries],
  );

  const handleReset = () => {
    setQuery("");
    setCategory("all");
    setSortBy("az");
    setFormatFilter("all");
  };

  const packName = category === "all" ? "iconova-all-icons" : `iconova-${category}-icons`;

  return (
    <div className="space-y-6">
      <CatalogFilterBar
        topControls={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder={`Search ${groupedAll.length.toLocaleString()} 3D & Soft-3D icons...`}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="filter-format" className="sr-only">
                Filter by asset format
              </label>
              <div className="relative">
                <Box
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                  aria-hidden="true"
                />
                <select
                  id="filter-format"
                  value={formatFilter}
                  onChange={(e) => setFormatFilter(e.target.value as FormatFilter)}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] py-3 pr-8 pl-9 text-sm font-medium text-[var(--color-ink)] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="all">All Formats</option>
                  <option value="png">Transparent PNG</option>
                  <option value="svg">Vector SVG</option>
                  <option value="glb">Interactive GLB</option>
                </select>
              </div>

              <label htmlFor="sort-icons" className="sr-only">
                Sort icons
              </label>
              <div className="relative">
                {sortBy === "az" ? (
                  <ArrowDownAZ
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Clock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                )}
                <select
                  id="sort-icons"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] py-3 pr-8 pl-9 text-sm font-medium text-[var(--color-ink)] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="az">A–Z</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>
          </div>
        }
        chips={
          <FilterChipScroller
            allCount={faceted.allCount}
            allLabel="All"
            chips={dynamicChips}
            selectedId={category}
            onSelect={setCategory}
            ariaLabel="Filter 3D and Soft-3D icons by category"
          />
        }
        subRow={
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
            <p className="font-mono">
              Showing{" "}
              <span className="font-semibold text-[var(--color-ink)]">
                {sortedEntries.length.toLocaleString()}
              </span>{" "}
              {sortedEntries.length === 1 ? "icon" : "icons"}
              {category !== "all" ? ` in ${category}` : ""}
            </p>
            {(query.trim() || category !== "all" || formatFilter !== "all") && (
              <button
                type="button"
                onClick={handleReset}
                className="font-semibold text-violet-600 hover:underline dark:text-violet-400"
              >
                Reset filters
              </button>
            )}
          </div>
        }
      />

      <CatalogResultsContainer>
        {!searchReady ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 sm:gap-4">
            {Array.from({ length: 12 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : sortedEntries.length > 0 ? (
          <IconGrid
            key={`${query}|${category}|${formatFilter}|${sortBy}`}
            groups={sortedEntries}
            priorityCount={6}
          />
        ) : (
          <EmptyState query={query} onReset={handleReset} />
        )}
      </CatalogResultsContainer>

      {sortedEntries.length > 0 && (
        <div className="glass-panel mt-8 rounded-3xl border p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--color-ink)]">
                Download {category === "all" ? "Filtered" : category} Icons as ZIP
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                Includes up to 120 transparent PNG files from{" "}
                {sortedEntries.length.toLocaleString()} matching icons plus per-set
                attribution notes.
              </p>
            </div>
            <DownloadPackButton
              icons={flatFilteredPrimaryIcons}
              packFileName={packName}
              label={`Download ZIP (${Math.min(120, flatFilteredPrimaryIcons.length)} PNGs)`}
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
