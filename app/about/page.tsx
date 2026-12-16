import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Sparkles } from "lucide-react";
import { IconRequestForm } from "@/components/IconRequestForm";
import { CONTACT_EMAIL, SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${SITE_NAME}`,
  description: `Learn about ${SITE_NAME}—a modern design resource platform offering curated 3D clay icons, 2D vector icons, and creative assets for teams and creators.`,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: `About ${SITE_NAME}`,
    description: `Learn about ${SITE_NAME}'s growing library of 3D and 2D design resources and request new icons.`,
    url: `${SITE_URL}/about`,
  },
  twitter: {
    card: "summary_large_image",
    title: `About ${SITE_NAME}`,
    description: `Learn about ${SITE_NAME}'s growing library of 3D and 2D design resources.`,
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>About {SITE_NAME}</span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        A Modern Design Resource Platform Built for Builders &amp; Creators
      </h1>

      <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          {SITE_NAME} is a modern design resource platform offering premium-quality 3D and
          2D icons, creative assets, and future-ready design resources for developers,
          startups, designers, and creators.
        </p>
        <p>
          Every 3D asset in our expanding library is rendered at 2000×2000 pixels on a
          clean transparent canvas alongside interactive GLB meshes and lightweight WebP
          previews, paired with thousands of customizable 2D SVG icons. Our simple
          attribution model keeps our curated assets free for personal and commercial
          work—just add a credit link back to{" "}
          <Link
            href="/license"
            className="font-semibold text-violet-600 underline decoration-violet-500/40 underline-offset-2 dark:text-violet-400"
          >
            {SITE_NAME}
          </Link>
          .
        </p>
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-6 dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Contact &amp; Partnerships
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Questions about licensing, custom 3D icon packs, partnerships, or feedback?
          Reach out anytime.
        </p>
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-violet-400/60 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
        >
          <Mail className="h-4 w-4 text-violet-500" aria-hidden="true" />
          <span>{CONTACT_EMAIL}</span>
        </a>
      </div>

      <section
        id="request-icon"
        aria-labelledby="request-icon-heading"
        className="mt-10 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900/75"
      >
        <h2
          id="request-icon-heading"
          className="text-xl font-bold text-slate-900 dark:text-white"
        >
          Request a Design Asset
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Missing an icon or visual asset for your startup, app, or deck? Suggest our next
          release below.
        </p>
        <IconRequestForm />
      </section>
    </div>
  );
}
