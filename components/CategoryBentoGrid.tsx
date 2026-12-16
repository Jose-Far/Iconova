import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getIconAltText, type IconItem } from "@/lib/sources";
import type { CategoryInfo } from "@/lib/site";

export interface CategoryShowcaseGroup {
  category: CategoryInfo & { count: number };
  samples: IconItem[];
}

interface CategoryBentoGridProps {
  groups: CategoryShowcaseGroup[];
}

export function CategoryBentoGrid({ groups }: CategoryBentoGridProps) {
  return (
    <section
      aria-labelledby="category-bento-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold tracking-widest text-violet-600 uppercase dark:text-cyan-400">
            CATEGORY BENTO
          </span>
          <h2
            id="category-bento-heading"
            className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
          >
            Curated packs by product domain
          </h2>
        </div>
        <Link
          href="/icons"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
        >
          <span>Explore full catalog</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-12">
        {groups.map((group, idx) => {
          const isWide = idx === 0 || idx === 3;
          const accent = group.samples[0]?.dominantColor || "#8B5CF6";
          return (
            <Link
              key={group.category.slug}
              href={`/categories/${group.category.slug}`}
              className={`glass-panel group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[var(--shadow-elevated)] ${
                isWide ? "md:col-span-7" : "md:col-span-5"
              }`}
            >
              <span
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle at 85% 20%, ${accent}26, transparent 65%)`,
                }}
                className="pointer-events-none absolute inset-0 opacity-70 transition-opacity group-hover:opacity-100"
              />

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-ink-muted)]">
                    {group.category.count.toLocaleString()} icons
                  </span>
                  <h3 className="font-display mt-3 text-xl font-bold text-[var(--color-ink)]">
                    {group.category.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 max-w-md text-xs leading-relaxed text-[var(--color-ink-muted)]">
                    {group.category.description}
                  </p>
                </div>

                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-[var(--color-ink-muted)] transition group-hover:border-violet-400/60 group-hover:text-[var(--color-ink)]">
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>

              <div className="relative z-10 mt-5 grid grid-cols-4 gap-2.5">
                {group.samples.slice(0, 4).map((sample) => (
                  <div
                    key={sample.slug}
                    className="flex aspect-square items-center justify-center rounded-2xl border border-[var(--color-border)] bg-black/[0.03] p-2.5 dark:bg-white/[0.04]"
                  >
                    <Image
                      src={sample.preview}
                      alt={getIconAltText(sample.name, sample.style)}
                      width={160}
                      height={160}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
