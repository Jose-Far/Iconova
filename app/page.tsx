import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Copy, Download, HeartHandshake } from "lucide-react";
import {
  CategoryBentoGrid,
  type CategoryShowcaseGroup,
} from "@/components/CategoryBentoGrid";
import { Hero } from "@/components/Hero";
import { HomeRails } from "@/components/HomeRails";
import { StatsShowcase } from "@/components/StatsShowcase";
import { groupIconsByVariant } from "@/lib/catalog";
import {
  getAllIconSummaries,
  getAllSources,
  getCategories,
  getFeaturedIcons,
  getNewestIcons,
  getPopularIcons,
  getStyleSummary,
  resolveAssetUrl,
} from "@/lib/icons";
import { getAll2DIcons } from "@/lib/icons-2d";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

const ogImageUrl = resolveAssetUrl("/brand/iconova-og.png");

export const metadata: Metadata = {
  title: {
    absolute: SITE_TITLE,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [ogImageUrl],
  },
};

const ATTRIBUTION_STEPS = [
  {
    step: "01",
    title: "Choose Format & Palette",
    description:
      "Pick crisp WebP previews, 1000px transparent PNGs, or switch any Soft 3D icon across 8 live SVG palettes.",
    icon: Download,
  },
  {
    step: "02",
    title: "Copy Per-Set Credit",
    description:
      "Every icon detail page and Quick Inspector automatically generates accurate HTML, Markdown, or text credit for its source pack.",
    icon: Copy,
  },
  {
    step: "03",
    title: "Ship with Confidence",
    description:
      "CC0 icons require no legal credit; CC BY 4.0 sets (like Iconsouk Soft 3D) include exact author & conversion notes ready to paste.",
    icon: HeartHandshake,
  },
];

export default function HomePage() {
  const publishedIcons = getAllIconSummaries();
  const uniqueIconsCount = groupIconsByVariant(publishedIcons).length;
  const sources = getAllSources();
  const styles = getStyleSummary();
  const categories = getCategories();
  const total2DCount = getAll2DIcons().length;

  const showcaseIcons = getFeaturedIcons();
  const popularIcons = getPopularIcons(24);
  const newIcons = getNewestIcons(24);

  // Pick top 4 categories with distinct previews for the Bento Category Showcase
  const sortedCategories = [...categories].sort((a, b) => b.count - a.count).slice(0, 4);
  const bentoGroups: CategoryShowcaseGroup[] = sortedCategories.map((category) => ({
    category,
    samples: publishedIcons
      .filter((icon) => icon.category === category.slug)
      .slice(0, 4),
  }));

  return (
    <div>
      <Hero
        iconCount={uniqueIconsCount}
        setCount={sources.length}
        styleCount={styles.length}
        showcaseIcons={showcaseIcons}
      />

      <StatsShowcase
        publishedIconsCount={uniqueIconsCount}
        setsCount={sources.length}
        stylesCount={styles.length}
        categoriesCount={categories.length}
        total2DCount={total2DCount}
      />

      <div className="border-y border-[var(--color-border)] bg-[var(--color-bg-elevated)]/60">
        <HomeRails
          popularIcons={popularIcons}
          newIcons={newIcons}
          styles={styles}
        />
      </div>

      <CategoryBentoGrid groups={bentoGroups} />

      <section
        aria-labelledby="attribution-steps-heading"
        className="border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)]/60"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span className="font-mono text-[11px] font-semibold tracking-widest text-violet-600 uppercase dark:text-cyan-400">
                TRANSPARENT LICENSING
              </span>
              <h2
                id="attribution-steps-heading"
                className="font-display mt-1.5 text-2xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-3xl"
              >
                How Attribution Works
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {SITE_NAME} pairs audited permissive icons with one-click per-set credits.
              </p>
            </div>
            <Link
              href="/credits"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
            >
              <span>View all sources &amp; credits</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {ATTRIBUTION_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="glass-panel rounded-3xl border p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-400/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] text-violet-600 dark:text-cyan-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold tracking-widest text-[var(--color-ink-muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold text-[var(--color-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
