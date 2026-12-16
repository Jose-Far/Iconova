"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

export interface FilterChipOption {
  id: string;
  label: string;
  count: number;
}

interface FilterChipScrollerProps {
  allCount: number;
  allLabel?: string;
  chips: FilterChipOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

export function FilterChipScroller({
  allCount,
  allLabel = "All",
  chips,
  selectedId,
  onSelect,
  ariaLabel = "Filter items",
}: FilterChipScrollerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncScrollState();
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(syncScrollState);
    observer.observe(el);
    window.addEventListener("resize", syncScrollState);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncScrollState);
    };
  }, [chips.length, syncScrollState]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const scrollByAmount = (delta: number) => {
    trackRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="relative flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        {canScrollLeft && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--color-bg-elevated)] via-[var(--color-bg-elevated)]/85 to-transparent"
            />
            <button
              type="button"
              onClick={() => scrollByAmount(-240)}
              aria-label="Scroll filters left"
              className="absolute top-1/2 left-0 z-20 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink)] shadow-sm transition hover:border-violet-400/60"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          onScroll={syncScrollState}
          role="group"
          aria-label={ariaLabel}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5 pr-2"
        >
          <button
            type="button"
            onClick={() => onSelect("all")}
            aria-pressed={selectedId === "all"}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              selectedId === "all"
                ? "bg-[#0f172a] text-white shadow-xs dark:bg-white dark:text-[#08090e]"
                : "border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] hover:border-violet-400/50 hover:text-[var(--color-ink)]"
            }`}
          >
            {allLabel} ({allCount.toLocaleString()})
          </button>

          {chips.map((chip) => {
            const active = selectedId === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onSelect(chip.id)}
                aria-pressed={active}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "bg-[#0f172a] text-white shadow-xs dark:bg-white dark:text-[#08090e]"
                    : "border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] hover:border-violet-400/50 hover:text-[var(--color-ink)]"
                }`}
              >
                {chip.label} ({chip.count.toLocaleString()})
              </button>
            );
          })}
        </div>

        {canScrollRight && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--color-bg-elevated)] via-[var(--color-bg-elevated)]/85 to-transparent"
            />
            <button
              type="button"
              onClick={() => scrollByAmount(240)}
              aria-label="Scroll filters right"
              className="absolute top-1/2 right-0 z-20 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink)] shadow-sm transition hover:border-violet-400/60"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {chips.length > 5 && (
        <div ref={moreRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-expanded={moreOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink)] shadow-xs transition hover:border-violet-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
          >
            <span>More</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {moreOpen && (
            <div
              role="listbox"
              aria-label="All filter options"
              className="glass-panel absolute right-0 z-40 mt-2 max-h-72 w-64 overflow-y-auto rounded-2xl border p-2 shadow-2xl"
            >
              <button
                type="button"
                role="option"
                aria-selected={selectedId === "all"}
                onClick={() => {
                  onSelect("all");
                  setMoreOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                  selectedId === "all"
                    ? "bg-violet-500/15 font-semibold text-violet-700 dark:text-violet-300"
                    : "text-[var(--color-ink)] hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                <span>{allLabel}</span>
                <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                  {allCount.toLocaleString()}
                </span>
              </button>
              {chips.map((chip) => {
                const active = selectedId === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSelect(chip.id);
                      setMoreOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      active
                        ? "bg-violet-500/15 font-semibold text-violet-700 dark:text-violet-300"
                        : "text-[var(--color-ink)] hover:bg-black/5 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="truncate">{chip.label}</span>
                    <span className="font-mono text-[11px] text-[var(--color-ink-muted)]">
                      {chip.count.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
