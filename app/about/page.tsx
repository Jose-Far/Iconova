import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Sparkles } from "lucide-react";
import { IconRequestForm } from "@/components/IconRequestForm";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${SITE_NAME}`,
  description: `The story behind ${SITE_NAME}, how to get in touch, and how to request new free 3D clay icons.`,
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: `About ${SITE_NAME}`,
    description: `Learn about ${SITE_NAME} and request new 3D clay icons.`,
    url: `${SITE_URL}/about`,
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span>About the Library</span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
        Soft 3D Clay Icons Built for Indie Makers &amp; Product Teams
      </h1>

      <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          {SITE_NAME} started with a simple frustration: finding cohesive, high-resolution
          3D clay icons for product launches and side projects usually meant buying
          expensive bundles or mixing mismatched styles.
        </p>
        <p>
          Every icon in this library is rendered at 2000×2000 pixels on a clean
          transparent canvas with lightweight WebP previews so your pages stay fast. Our
          attribution model keeps every pack completely free for personal and commercial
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
          Questions about licensing, custom 3D icon commissions, or feedback? Reach out
          anytime.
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
          Request a 3D Icon
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Missing a symbol for your startup, dashboard, or deck? Suggest our next drop
          below.
        </p>
        <IconRequestForm />
      </section>
    </div>
  );
}
