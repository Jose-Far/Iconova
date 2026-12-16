import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AttributionBox } from "@/components/AttributionBox";
import { DownloadPackButton } from "@/components/DownloadPackButton";
import { IconGrid } from "@/components/IconGrid";
import { getCategories, getCategoryBySlug, getIconsByCategory } from "@/lib/icons";
import { SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams(): Promise<Array<{ category: string }>> {
  return getCategories().map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const info = getCategoryBySlug(category);

  if (!info) {
    return { title: "Category Not Found" };
  }

  const title = `Free 3D ${info.name} Icons (PNG & GLB Pack) | ${SITE_NAME}`;
  return {
    title: {
      absolute: title,
    },
    description: info.description,
    keywords: [...SITE_KEYWORDS, `${info.name} icons`, `3D ${info.slug} icons`],
    alternates: {
      canonical: `/categories/${info.slug}`,
    },
    openGraph: {
      title,
      description: info.description,
      url: `${SITE_URL}/categories/${info.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: info.description,
    },
  };
}

async function CategoryContent({ params }: CategoryPageProps) {
  const { category } = await params;
  const info = getCategoryBySlug(category);

  if (!info) {
    notFound();
  }

  const icons = getIconsByCategory(category);
  const allCategories = getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Link
        href="/icons"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:text-slate-400 dark:hover:text-violet-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All Categories</span>
      </Link>

      <div className="mt-5 flex flex-col gap-6 rounded-3xl border border-slate-200/90 bg-slate-50/80 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/60">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
            {icons.length} {icons.length === 1 ? "Icon" : "Icons"} in Category
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {info.name} 3D Icons
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            {info.description}
          </p>
        </div>

        <DownloadPackButton
          icons={icons}
          packFileName={`iconova-${info.slug}-pack`}
          label={`Download ${info.name} Pack (ZIP)`}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {allCategories.map((cat) => {
          const active = cat.slug === info.slug;
          return (
            <Link
              key={cat.slug}
              href={`/categories/${cat.slug}`}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                active
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-violet-400/60 hover:text-violet-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-violet-500/50"
              }`}
            >
              {cat.name} ({cat.count})
            </Link>
          );
        })}
      </div>

      <div className="mt-8">
        <IconGrid icons={icons} priorityCount={5} />
      </div>

      <div className="mt-12">
        <AttributionBox title={`Attribution for ${info.name} Pack`} />
      </div>
    </div>
  );
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-900/70" />
        </div>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}
