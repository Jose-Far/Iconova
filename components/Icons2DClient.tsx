"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownAZ, Clock, History, Loader2, Sparkles } from "lucide-react";
import type { Icon2DItem, Icon2DSetInfo } from "@/lib/icons-2d";
import { useBulk2DStore } from "@/lib/stores/bulk-2d-store";
import { usePlatformStore } from "@/lib/stores/platform-store";
import type { AssetSortOption, PaginatedAssetsResult } from "@/lib/types/assets";
import { Bulk2DTray } from "./Bulk2DTray";
import { SearchBar } from "./SearchBar";
import { VirtualizedIcon2DGrid } from "./VirtualizedIcon2DGrid";
import { CatalogFilterBar, CatalogResultsContainer } from "./catalog/CatalogFilterBar";
import { FilterChipScroller } from "./catalog/FilterChipScroller";

interface Icons2DClientProps {
  sets: Icon2DSetInfo[];
  totalCount: number;
}

const PAGE_LIMIT = 72;

export function Icons2DClient({ sets, totalCount }: Icons2DClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get("q") ?? "");
  const [selectedSet, setSelectedSet] = useState(searchParams.get("set") ?? "all");
  const [sortBy, setSortBy] = useState<AssetSortOption>(
    (searchParams.get("sort") as AssetSortOption) || "az",
  );

  const [icons, setIcons] = useState<Icon2DItem[]>([]);
  const [facetSets, setFacetSets] = useState<Array<{ id: string; name: string; count: number }>>(
    () => sets.map((s) => ({ id: s.id, name: s.name, count: s.count })),
  );
  const [totalMatches, setTotalMatches] = useState(totalCount);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const { recentSearches, addRecentSearch, clearRecentSearches } = usePlatformStore();
  const { selected, selectMany, clearAll } = useBulk2DStore();

  const requestKey = `${debouncedQuery.trim()}|${selectedSet}|${sortBy}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
      if (query.trim().length >= 2) {
        addRecentSearch(query.trim());
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [addRecentSearch, query]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedQuery.trim()) nextParams.set("q", debouncedQuery.trim());
    if (selectedSet !== "all") nextParams.set("set", selectedSet);
    if (sortBy !== "az") nextParams.set("sort", sortBy);

    const nextQuery = nextParams.toString();
    const currentQuery = searchParams.toString();
    if (nextQuery !== currentQuery) {
      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
        scroll: false,
      });
    }
  }, [debouncedQuery, pathname, router, searchParams, selectedSet, sortBy]);

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      dimension: "2d",
      limit: String(PAGE_LIMIT),
      page: "1",
      sort: sortBy,
    });
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
    if (selectedSet !== "all") params.set("collection", selectedSet);

    fetch(`/api/assets?${params.toString()}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data: PaginatedAssetsResult) => {
        const mapped: Icon2DItem[] = data.items.map((item) => ({
          slug: item.slug,
          name: item.name,
          set: item.collectionSlug,
          license: item.license,
          sourceUrl: item.sourceUrl ?? "",
          tags: item.tags,
          svgPath: item.previewUrl,
        }));
        setIcons(mapped);
        setTotalMatches(data.total);
        if (data.facets?.collections) {
          setFacetSets(
            data.facets.collections.map((c) => ({
              id: c.id,
              name: c.name,
              count: c.count,
            })),
          );
        }
        setPage(1);
        setHasMore(data.hasMore);
        setSuggestions(data.suggestions ?? []);
        setLoadedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [debouncedQuery, requestKey, selectedSet, sortBy]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const params = new URLSearchParams({
        dimension: "2d",
        limit: String(PAGE_LIMIT),
        page: String(nextPage),
        sort: sortBy,
      });
      if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim());
      if (selectedSet !== "all") params.set("collection", selectedSet);

      const res = await fetch(`/api/assets?${params.toString()}`);
      const data = (await res.json()) as PaginatedAssetsResult;
      const mapped: Icon2DItem[] = data.items.map((item) => ({
        slug: item.slug,
        name: item.name,
        set: item.collectionSlug,
        license: item.license,
        sourceUrl: item.sourceUrl ?? "",
        tags: item.tags,
        svgPath: item.previewUrl,
      }));
      setIcons((prev) => [...prev, ...mapped]);
      setPage(nextPage);
      setHasMore(data.hasMore);
    } finally {
      setLoadingMore(false);
    }
  };

  // Derive All count directly from active facet set counts so All, chips, and Showing always agree
  const allSetsCount = useMemo(
    () => facetSets.reduce((sum, s) => sum + s.count, 0),
    [facetSets],
  );

  const visibleChipOptions = useMemo(
    () =>
      facetSets
        .filter((s) => s.count > 0 || s.id === selectedSet)
        .map((s) => ({ id: s.id, label: s.name, count: s.count })),
    [facetSets, selectedSet],
  );

  const activeSetMeta = sets.find((s) => s.id === selectedSet);

  return (
    <div className="space-y-6">
      <CatalogFilterBar
        topControls={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder={`Search ${totalCount.toLocaleString()} open-source 2D SVG icons...`}
            />

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="select-2d-set" className="sr-only">
                Filter by icon set
              </label>
              <select
                id="select-2d-set"
                value={selectedSet}
                onChange={(e) => setSelectedSet(e.target.value)}
                className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-4 py-3 text-sm font-medium text-[var(--color-ink)] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 sm:w-52"
              >
                <option value="all">All sets ({allSetsCount.toLocaleString()})</option>
                {facetSets.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.name} ({set.count.toLocaleString()})
                  </option>
                ))}
              </select>

              <div className="relative">
                <label htmlFor="sort-2d-icons" className="sr-only">
                  Sort icons
                </label>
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
                  id="sort-2d-icons"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as AssetSortOption)}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] py-3 pr-8 pl-9 text-sm font-medium text-[var(--color-ink)] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="az">A–Z</option>
                  <option value="relevance">Relevance</option>
                  <option value="popular">Popular</option>
                </select>
              </div>
            </div>
          </div>
        }
        chips={
          <FilterChipScroller
            allCount={allSetsCount}
            allLabel="All"
            chips={visibleChipOptions}
            selectedId={selectedSet}
            onSelect={setSelectedSet}
            ariaLabel="Filter 2D icons by source set"
          />
        }
        subRow={
          <div className="space-y-2.5">
            {(recentSearches.length > 0 || suggestions.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {recentSearches.length > 0 && (
                  <>
                    <span className="inline-flex items-center gap-1 font-mono text-[var(--color-ink-muted)]">
                      <History className="h-3 w-3" aria-hidden="true" />
                      Recent:
                    </span>
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2 py-0.5 text-[var(--color-ink)] hover:border-violet-400/60"
                      >
                        {term}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="ml-1 text-[var(--color-ink-muted)] underline hover:text-[var(--color-ink)]"
                    >
                      Clear
                    </button>
                  </>
                )}

                {!query.trim() && suggestions.length > 0 && (
                  <>
                    <span className="ml-2 inline-flex items-center gap-1 font-mono text-[var(--color-ink-muted)]">
                      <Sparkles className="h-3 w-3 text-violet-500" aria-hidden="true" />
                      Popular:
                    </span>
                    {suggestions.slice(0, 5).map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2 py-0.5 text-[var(--color-ink)] hover:border-violet-400/60"
                      >
                        {term}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
              <p className="font-mono">
                Showing{" "}
                <span className="font-semibold text-[var(--color-ink)]">
                  {loading ? "..." : icons.length.toLocaleString()}
                </span>{" "}
                of {totalMatches.toLocaleString()} icons
                {activeSetMeta
                  ? ` · ${activeSetMeta.name} (${activeSetMeta.license})`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {!loading && icons.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      selectMany(
                        icons.map((i) => ({
                          slug: i.slug,
                          name: i.name,
                          set: i.set,
                          svgPath: i.svgPath,
                          license: i.license,
                        })),
                      )
                    }
                    className="font-semibold text-[var(--color-ink)] underline decoration-neutral-400/50 underline-offset-2 hover:text-violet-600 dark:hover:text-violet-300"
                  >
                    Select all visible ({icons.length})
                  </button>
                )}
                {selected.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="font-semibold text-rose-600 hover:text-rose-500 dark:text-rose-400"
                  >
                    Clear ({selected.length})
                  </button>
                )}
                <Link
                  href="/credits"
                  className="font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
                >
                  View all licenses &amp; credits →
                </Link>
              </div>
            </div>
          </div>
        }
      />

      <CatalogResultsContainer>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {Array.from({ length: 24 }).map((_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="h-[132px] animate-pulse rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] p-3"
              />
            ))}
          </div>
        ) : icons.length > 0 ? (
          <>
            <VirtualizedIcon2DGrid icons={icons} />
            {hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-6 py-3 text-sm font-semibold text-[var(--color-ink)] shadow-xs transition hover:border-violet-400/60 disabled:opacity-60"
                >
                  {loadingMore && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {loadingMore
                      ? "Loading..."
                      : `Load more (${(totalMatches - icons.length).toLocaleString()} remaining)`}
                  </span>
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-solid)] px-6 py-16 text-center">
            <p className="text-base font-bold text-[var(--color-ink)]">
              No 2D icons matched &ldquo;{query}&rdquo;
            </p>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              Try clearing your search or switching icon sets.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedSet("all");
                setSortBy("az");
              }}
              className="mt-4 rounded-full bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-[#08090e]"
            >
              Reset filters
            </button>
          </div>
        )}
      </CatalogResultsContainer>

      <Bulk2DTray />
    </div>
  );
}
