import { Suspense } from "react";
import type { Metadata } from "next";
import { BrowseClient } from "@/components/BrowseClient";
import { SkeletonCard } from "@/components/SkeletonCard";
import { getAllIcons, getCategories } from "@/lib/icons";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Browse Free 3D Clay Icons",
  description: `Search and filter all free 3D clay icons from ${SITE_NAME}. Download high-resolution transparent PNGs or category ZIP packs.`,
  alternates: {
    canonical: "/icons",
  },
  openGraph: {
    title: `Browse Free 3D Clay Icons | ${SITE_NAME}`,
    description: `Search and filter all free 3D clay icons from ${SITE_NAME}.`,
    url: `${SITE_URL}/icons`,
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
  const icons = getAllIcons();
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Browse 3D Clay Icons
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
          Instant fuzzy search across {icons.length} handcrafted 3D icons. Free for
          personal and commercial use with attribution.
        </p>
      </div>

      <Suspense fallback={<BrowseLoadingFallback />}>
        <BrowseClient icons={icons} categories={categories} />
      </Suspense>
    </div>
  );
}
