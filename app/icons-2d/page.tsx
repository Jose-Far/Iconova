import { Suspense } from "react";
import type { Metadata } from "next";
import { Icons2DClient } from "@/components/Icons2DClient";
import { get2DSets, getAll2DIcons } from "@/lib/icons-2d";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Browse Free 2D SVG Icons",
  description: `Search and download open-source 2D SVG icons across 14 curated permissive sets on ${SITE_NAME}. Export SVG or 512px PNG.`,
  alternates: {
    canonical: "/icons-2d",
  },
  openGraph: {
    title: `Browse Free 2D SVG Icons | ${SITE_NAME}`,
    description: `Search open-source 2D SVG icons across 14 curated permissive sets.`,
    url: `${SITE_URL}/icons-2d`,
  },
};

function Icons2DLoadingFallback() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
      {Array.from({ length: 24 }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-[132px] animate-pulse rounded-2xl border border-neutral-200/80 bg-white p-3 dark:border-white/10 dark:bg-[#141414]"
        />
      ))}
    </div>
  );
}

export default function Icons2DPage() {
  const allIcons = getAll2DIcons();
  const sets = get2DSets();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
            <span>
              {allIcons.length.toLocaleString()} SVG ICONS · {sets.length} SETS
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#121212] sm:text-4xl dark:text-white">
            2D Open-Source SVG Icons
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            Search across permissively licensed 2D icon libraries. Copy clean SVG markup,
            download raw `.svg`, or export a transparent 512px PNG.
          </p>
        </div>
      </div>

      <Suspense fallback={<Icons2DLoadingFallback />}>
        <Icons2DClient sets={sets} totalCount={allIcons.length} />
      </Suspense>
    </div>
  );
}
