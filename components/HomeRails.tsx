"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { groupIconsByVariant } from "@/lib/catalog";
import type { IconItem } from "@/lib/sources";
import { IconCard } from "./IconCard";

interface StyleSummaryItem {
  id: string;
  label: string;
  count: number;
}

interface HomeRailsProps {
  popularIcons: IconItem[];
  newIcons: IconItem[];
  styles: StyleSummaryItem[];
}

export function HomeRails({ popularIcons, newIcons, styles }: HomeRailsProps) {
  const [activeStyle, setActiveStyle] = useState<string>("all");

  const groupedPopular = useMemo(() => {
    const base =
      activeStyle === "all"
        ? popularIcons
        : popularIcons.filter((item) => item.style === activeStyle);
    return groupIconsByVariant(base).slice(0, 6);
  }, [activeStyle, popularIcons]);

  const groupedNew = useMemo(() => {
    const base =
      activeStyle === "all"
        ? newIcons
        : newIcons.filter((item) => item.style === activeStyle);
    return groupIconsByVariant(base).slice(0, 6);
  }, [activeStyle, newIcons]);

  return (
    <section
      aria-labelledby="home-rails-heading"
      className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8"
    >
      {/* Interactive Style Chips */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="home-rails-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
          >
            Explore by Visual Style
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Filter trending and newly added icons across Clay, Color 3D, and Soft 3D.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter home rails by style"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setActiveStyle("all")}
            aria-pressed={activeStyle === "all"}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              activeStyle === "all"
                ? "bg-[#0f172a] text-white shadow-xs dark:bg-white dark:text-[#08090e]"
                : "border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            }`}
          >
            All Styles
          </button>
          {styles.map((style) => {
            const active = activeStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setActiveStyle(style.id)}
                aria-pressed={active}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "bg-gradient-to-r from-violet-600 to-cyan-600 text-white shadow-xs"
                    : "border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] hover:border-violet-400/50 hover:text-[var(--color-ink)]"
                }`}
              >
                {style.label} ({style.count.toLocaleString()})
              </button>
            );
          })}
        </div>
      </div>

      {/* Popular Rail */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold text-[var(--color-ink)] sm:text-xl">
              Popular Icons
            </h3>
          </div>
          <Link
            href="/icons"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
          >
            <span>View all popular</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
          {groupedPopular.map((entry) => (
            <IconCard
              key={entry.groupId}
              icon={entry.primary}
              variants={entry.variants}
              displayName={entry.displayName}
              priority={false}
            />
          ))}
        </div>
      </div>

      {/* New Rail */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <h3 className="font-display text-lg font-bold text-[var(--color-ink)] sm:text-xl">
              New Arrivals
            </h3>
          </div>
          <Link
            href="/icons?sort=newest"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
          >
            <span>Browse newest</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
          {groupedNew.map((entry) => (
            <IconCard
              key={entry.groupId}
              icon={entry.primary}
              variants={entry.variants}
              displayName={entry.displayName}
              priority={false}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
