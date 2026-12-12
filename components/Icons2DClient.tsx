"use client";

import { useEffect, useState } from "react";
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
    (searchParams.get("sort") as AssetSortOption) || "relevance",
  );

  const [icons, setIcons] = useState<Icon2DItem[]>([]);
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
    if (sortBy !== "relevance") nextParams.set("sort", sortBy);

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

  const activeSetMeta = sets.find((s) => s.id === selectedSet);

  return (
    <div className="space-y-6">
      <div className="sticky top-16 z-30 -mx-4 border-y border-neutral-200/80 bg-[#F5F5F5]/90 px-4 py-4 backdrop-blur-lg sm:mx-0 sm:rounded-3xl sm:border sm:px-5 dark:border-white/10 dark:bg-[#0D0D0D]/90">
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
              className="w-full rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-[#121212] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 sm:w-52 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-100"
            >
              <option value="all">All sets ({totalCount})</option>
              {sets.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.name} ({set.count})
                </option>
              ))}
            </select>

            <div className="relative">
              <label htmlFor="sort-2d-icons" className="sr-only">
                Sort icons
              </label>
              {sortBy === "az" ? (
                <ArrowDownAZ
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
              ) : (
                <Clock
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
              )}
              <select
                id="sort-2d-icons"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as AssetSortOption)}
                className="rounded-2xl border border-neutral-200 bg-white py-3 pr-8 pl-9 text-sm font-medium text-[#121212] shadow-xs transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-100"
              >
                <option value="relevance">Relevance</option>
                <option value="az">A–Z</option>
                <option value="popular">Popular</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSet("all")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedSet === "all"
                ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300"
            }`}
          >
            All ({totalCount})
          </button>
          {sets.map((set) => (
            <button
              key={set.id}
              type="button"
              onClick={() => setSelectedSet(set.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedSet === set.id
                  ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                  : "border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300"
              }`}
            >
              {set.name} ({set.count})
            </button>
          ))}
        </div>

        {(recentSearches.length > 0 || suggestions.length > 0) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {recentSearches.length > 0 && (
              <>
                <span className="inline-flex items-center gap-1 font-mono text-neutral-500 dark:text-neutral-400">
                  <History className="h-3 w-3" aria-hidden="true" />
                  Recent:
                </span>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-lg border border-neutral-200 bg-white px-2 py-0.5 text-neutral-700 hover:border-violet-400/60 dark:border-white/10 dark:bg-[#161616] dark:text-neutral-300"
                  >
                    {term}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="ml-1 text-neutral-400 underline hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  Clear
                </button>
              </>
            )}

            {!query.trim() && suggestions.length > 0 && (
              <>
                <span className="ml-2 inline-flex items-center gap-1 font-mono text-neutral-500 dark:text-neutral-400">
                  <Sparkles className="h-3 w-3 text-violet-500" aria-hidden="true" />
                  Popular:
                </span>
                {suggestions.slice(0, 5).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-lg border border-neutral-200 bg-white px-2 py-0.5 text-neutral-700 hover:border-violet-400/60 dark:border-white/10 dark:bg-[#161616] dark:text-neutral-300"
                  >
                    {term}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
          <p className="font-mono">
            Showing{" "}
            <span className="font-semibold text-[#121212] dark:text-white">
              {loading ? "..." : icons.length.toLocaleString()}
            </span>{" "}
            of {totalMatches.toLocaleString()} icons
            {activeSetMeta ? ` · ${activeSetMeta.name} (${activeSetMeta.license})` : ""}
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
                className="font-semibold text-neutral-700 underline decoration-neutral-400/50 underline-offset-2 hover:text-[#121212] dark:text-neutral-300 dark:hover:text-white"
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

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {Array.from({ length: 24 }).map((_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-[132px] animate-pulse rounded-2xl border border-neutral-200/80 bg-white p-3 dark:border-white/10 dark:bg-[#141414]"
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
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-6 py-3 text-sm font-semibold text-[#121212] shadow-xs transition hover:border-violet-400/60 disabled:opacity-60 dark:border-white/15 dark:bg-[#141414] dark:text-white"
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
        <div className="rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center dark:border-white/15 dark:bg-[#141414]">
          <p className="text-base font-bold text-[#121212] dark:text-white">
            No 2D icons matched &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Try clearing your search or switching icon sets.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedSet("all");
              setSortBy("relevance");
            }}
            className="mt-4 rounded-full bg-[#121212] px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-[#121212]"
          >
            Reset filters
          </button>
        </div>
      )}

      <Bulk2DTray />
    </div>
  );
}
