import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Copy, Download, HeartHandshake } from "lucide-react";
import { BentoShowcase } from "@/components/BentoShowcase";
import { Hero } from "@/components/Hero";
import { HomeCatalog } from "@/components/HomeCatalog";
import { QuickIntegration } from "@/components/QuickIntegration";
import { getAllIcons, getCategories, getFeaturedIcons } from "@/lib/icons";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    absolute: `${SITE_NAME} — Free 3D Clay Icons for Your Next Project`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${SITE_NAME} — Free 3D Clay Icons for Your Next Project`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
  },
};

const ATTRIBUTION_STEPS = [
  {
    step: "01",
    title: "Download PNG or Batch ZIP",
    description:
      "Click any 3D icon to inspect or download its 2000×2000 transparent PNG, or queue multiple icons in the Batch Tray.",
    icon: Download,
  },
  {
    step: "02",
    title: "Copy the Credit Snippet",
    description:
      "Grab the HTML link or plain-text credit directly from the modal, catalog bar, or footer in one click.",
    icon: Copy,
  },
  {
    step: "03",
    title: "Add a Visible Credit Link",
    description:
      "Paste the attribution link in your site footer, about page, app settings, or closing slide to keep the library free.",
    icon: HeartHandshake,
  },
];

export default function HomePage() {
  const allIcons = getAllIcons();
  const featuredIcons = getFeaturedIcons();
  const categories = getCategories();

  return (
    <div>
      <Hero
        iconCount={allIcons.length}
        categoryCount={categories.length}
        showcaseIcons={featuredIcons}
      />

      <HomeCatalog icons={allIcons} categories={categories} />

      <div className="border-y border-neutral-200/80 bg-white/60 dark:border-white/10 dark:bg-[#111111]">
        <BentoShowcase icons={featuredIcons} />
      </div>

      <section
        aria-labelledby="attribution-steps-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="attribution-steps-heading"
              className="text-2xl font-extrabold tracking-tight text-[#121212] sm:text-3xl dark:text-white"
            >
              How Attribution Works
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Every 3D icon is 100% free for personal and commercial projects in exchange
              for a simple credit link.
            </p>
          </div>
          <Link
            href="/license"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 transition hover:text-violet-500 dark:text-violet-400"
          >
            <span>Read full license</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {ATTRIBUTION_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#141414]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-violet-600 dark:border-white/10 dark:bg-white/5 dark:text-violet-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-bold tracking-widest text-neutral-400">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#121212] dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="border-t border-neutral-200/80 bg-white/60 pb-6 dark:border-white/10 dark:bg-[#111111]">
        <QuickIntegration />
      </div>
    </div>
  );
}
