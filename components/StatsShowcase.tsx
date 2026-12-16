"use client";

import { motion } from "framer-motion";
import { Boxes, FolderKanban, Layers, Sparkles } from "lucide-react";

interface StatsShowcaseProps {
  publishedIconsCount: number;
  setsCount: number;
  stylesCount: number;
  categoriesCount: number;
  total2DCount: number;
}

export function StatsShowcase({
  publishedIconsCount,
  setsCount,
  stylesCount,
  categoriesCount,
  total2DCount,
}: StatsShowcaseProps) {
  const stats = [
    {
      value: publishedIconsCount.toLocaleString("en-US"),
      label: "Published 3D & Soft Icons",
      sublabel: `Plus ${total2DCount.toLocaleString()}+ 2D SVG icons in studio`,
      icon: Boxes,
      glow: "rgba(139, 92, 246, 0.25)",
    },
    {
      value: String(setsCount),
      label: "Audited Source Sets",
      sublabel: "Strict license policy & attribution",
      icon: FolderKanban,
      glow: "rgba(56, 189, 248, 0.25)",
    },
    {
      value: String(stylesCount),
      label: "Distinct Styles",
      sublabel: "Clay, Color 3D & 8-palette Soft 3D",
      icon: Sparkles,
      glow: "rgba(236, 72, 153, 0.22)",
    },
    {
      value: String(categoriesCount),
      label: "Curated Categories",
      sublabel: "Self-hosted WebP, PNG & SVG",
      icon: Layers,
      glow: "rgba(16, 185, 129, 0.22)",
    },
  ];

  return (
    <section
      aria-labelledby="ecosystem-stats-heading"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[11px] font-semibold tracking-widest text-violet-600 uppercase dark:text-cyan-400">
            LIVE CATALOG METRICS
          </span>
          <h2
            id="ecosystem-stats-heading"
            className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
          >
            Built from audited open-source packs
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
          Lightweight WebP grid previews, full transparency, and verified per-set credits.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 26,
                delay: idx * 0.04,
              }}
              className="glass-panel relative overflow-hidden rounded-3xl border p-6"
            >
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle, ${stat.glow}, transparent 70%)`,
                }}
                className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full blur-2xl"
              />
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-violet-600 dark:text-cyan-400">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="font-display mt-5 text-3xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-bold text-[var(--color-ink)]">{stat.label}</p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                {stat.sublabel}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
