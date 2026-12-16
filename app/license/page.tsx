import type { Metadata } from "next";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { AttributionBox } from "@/components/AttributionBox";
import { SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "License & Attribution",
  description: `Plain-language license for ${SITE_NAME} 3D and 2D design assets. Free for personal and commercial projects with visible attribution.`,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/license",
  },
  openGraph: {
    title: `License & Attribution | ${SITE_NAME}`,
    description: `Free for personal and commercial use with simple ${SITE_NAME} attribution.`,
    url: `${SITE_URL}/license`,
  },
  twitter: {
    card: "summary_large_image",
    title: `License & Attribution | ${SITE_NAME}`,
    description: `Free for personal and commercial use with simple ${SITE_NAME} attribution.`,
  },
};

export default function LicensePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        Simple, Creator-Friendly License
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        Curated 3D and creative assets on {SITE_NAME} are free for personal and commercial
        projects when you include a visible attribution link.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-6 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-base font-bold">What Is Allowed</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            <li>• Personal and commercial websites &amp; landing pages</li>
            <li>• Web and mobile applications (SaaS, client projects)</li>
            <li>• Pitch decks, slides, newsletters, and social posts</li>
            <li>• Resizing, cropping, and color-adjusting for your UI</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-violet-500/25 bg-violet-500/5 p-6 dark:bg-violet-500/10">
          <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300">
            <Info className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-base font-bold">What Is Required</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            <li>• A visible credit link back to {SITE_URL}</li>
            <li>• Place credit in your site footer, about page, or app credits</li>
            <li>• For videos or slides, credit in the description or closing slide</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-6 dark:bg-rose-500/10">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
            <XCircle className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-base font-bold">What Is Not Allowed</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
            <li>• Reselling or sublicensing the icons as your own icon pack</li>
            <li>• Uploading icons to stock marketplaces or icon aggregators</li>
            <li>• Claiming authorship or minting icons as standalone assets</li>
          </ul>
        </div>
      </div>

      <div className="mt-10">
        <AttributionBox title="Copy-Paste Attribution Snippets" />
      </div>
    </div>
  );
}
