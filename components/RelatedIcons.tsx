import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { IconItem } from "@/lib/icons";
import { CATEGORIES } from "@/lib/site";
import { IconGrid } from "./IconGrid";

interface RelatedIconsProps {
  icons: IconItem[];
  categorySlug: string;
}

export function RelatedIcons({ icons, categorySlug }: RelatedIconsProps) {
  if (icons.length === 0) return null;

  const categoryName =
    CATEGORIES[categorySlug as keyof typeof CATEGORIES]?.name ?? categorySlug;

  return (
    <section aria-labelledby="related-icons-heading" className="mt-16">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2
            id="related-icons-heading"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            More {categoryName} Icons
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Related 3D clay icons from the {categoryName.toLowerCase()} collection.
          </p>
        </div>
        <Link
          href={`/categories/${categorySlug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 transition hover:text-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:text-violet-400"
        >
          <span>View category</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <IconGrid icons={icons} />
    </section>
  );
}
