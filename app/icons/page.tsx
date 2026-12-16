import { Suspense } from "react";
import type { Metadata } from "next";
import { BrowseClient } from "@/components/BrowseClient";
import { SkeletonCard } from "@/components/SkeletonCard";
import { groupIconsByVariant } from "@/lib/catalog";
import { getAllIconSummaries, getCategories } from "@/lib/icons";
import { SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Browse Free 3D Clay Icons",
  description: `Explore ${SITE_NAME}'s growing library of free 3D clay icons, interactive GLB models, and 2000×2000 transparent PNG assets for apps, websites, and presentations.`,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/icons",
  },
  openGraph: {
    title: `Browse Free 3D Clay Icons | ${SITE_NAME}`,
    description: `Explore ${SITE_NAME}'s expanding library of free 3D clay icons and category ZIP packs.`,
    url: `${SITE_URL}/icons`,
  },
  twitter: {
    card: "summary_large_image",
    title: `Browse Free 3D Clay Icons | ${SITE_NAME}`,
    description: `Explore ${SITE_NAME}'s expanding library of free 3D clay icons and category ZIP packs.`,
  },
};

function BrowseLoadingFallback() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 sm:gap-5">
      {Array.from({ length: 10 }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

export default function IconsBrowsePage() {
  const icons = getAllIconSummaries();
  const categories = getCategories();
  const uniqueCount = groupIconsByVariant(icons).length;

  return (
    <div
      data-cursor-theme="blue"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
    >
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-4xl">
          Browse {uniqueCount.toLocaleString()} 3D &amp; Soft Icons
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
          Explore {SITE_NAME}&apos;s expanding library of 3D clay, color, and 8-palette
          soft-3D icons with toggleable finishes and verified per-set attribution.
        </p>
      </div>

      <Suspense fallback={<BrowseLoadingFallback />}>
        <BrowseClient icons={icons} categories={categories} />
      </Suspense>
    </div>
  );
}
