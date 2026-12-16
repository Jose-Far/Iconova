import Link from "next/link";
import { SearchX } from "lucide-react";
import { REQUEST_ICON_URL, SITE_NAME } from "@/lib/site";

interface EmptyStateProps {
  query?: string;
  onReset?: () => void;
}

export function EmptyState({ query, onReset }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
        {query
          ? `No ${SITE_NAME} assets found for "${query}"`
          : `No ${SITE_NAME} assets match these filters`}
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
        Try a broader keyword or reset your filters. Still looking for something specific?
        Request a new asset for our expanding library.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:border-violet-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Clear filters
          </button>
        )}
        <Link
          href={REQUEST_ICON_URL}
          className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
        >
          Request an icon
        </Link>
      </div>
    </div>
  );
}
