import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Lock, Scale, ShieldAlert } from "lucide-react";
import { getAllSources } from "@/lib/icons";
import { get2DSets, getAll2DIcons } from "@/lib/icons-2d";
import { SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Credits & Open-Source Licenses",
  description: `Full attribution, upstream repositories, and license transparency for every 2D and 3D design resource on ${SITE_NAME}.`,
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: "/credits",
  },
  openGraph: {
    title: `Credits & Licenses | ${SITE_NAME}`,
    description: `Open-source 2D & 3D icon sources and ${SITE_NAME} asset license credits.`,
    url: `${SITE_URL}/credits`,
  },
  twitter: {
    card: "summary_large_image",
    title: `Credits & Licenses | ${SITE_NAME}`,
    description: `Open-source 2D & 3D icon sources and ${SITE_NAME} asset license credits.`,
  },
};

export default function CreditsPage() {
  const sources3D = getAllSources();
  const total3D = sources3D.reduce((sum, s) => sum + s.count, 0);
  const sets2D = get2DSets();
  const total2D = getAll2DIcons().length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
        <Scale className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
        <span>OPEN-SOURCE CREDITS &amp; ATTRIBUTION</span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#121212] sm:text-4xl dark:text-white">
        Icon Sources &amp; Licenses
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
        Every icon across our {total3D.toLocaleString()} 3D &amp; soft-3D catalog and{" "}
        {total2D.toLocaleString()}+ 2D SVG library is listed below with its creator,
        license, required credit wording, and upstream repository.
      </p>

      {/* 3D & Soft-3D Sources Section */}
      <section aria-labelledby="sources-3d-heading" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="sources-3d-heading"
              className="text-xl font-bold tracking-tight text-[#121212] dark:text-white"
            >
              3D &amp; Soft-3D Icon Sets ({sources3D.length})
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              First-party ICONOVA Original icons are kept separate from third-party
              open-source collections.
            </p>
          </div>
          <Link
            href="/license"
            className="rounded-full bg-[#121212] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#121212]"
          >
            View {SITE_NAME} License
          </Link>
        </div>

        <div className="mt-4 overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-xs dark:border-white/10 dark:bg-[#141414]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200/80 bg-neutral-50 font-mono text-xs text-neutral-600 uppercase dark:border-white/10 dark:bg-[#111111] dark:text-neutral-400">
                <tr>
                  <th className="px-5 py-3.5">Set</th>
                  <th className="px-5 py-3.5">Author</th>
                  <th className="px-5 py-3.5">Icons</th>
                  <th className="px-5 py-3.5">License</th>
                  <th className="px-5 py-3.5">Required Attribution / Note</th>
                  <th className="px-5 py-3.5">Repo / Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 dark:divide-white/10">
                {sources3D.map((set) => (
                  <tr
                    key={set.id}
                    className="align-top transition hover:bg-neutral-50/80 dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4 font-semibold text-[#121212] dark:text-white">
                      <Link
                        href={`/icons?q=${encodeURIComponent(set.id === "original" ? "" : set.author)}`}
                        className="hover:text-violet-600 dark:hover:text-violet-300"
                      >
                        {set.name}
                      </Link>
                      {!set.repackAllowed && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          No ZIP repack
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-neutral-700 dark:text-neutral-300">
                      {set.author}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-neutral-700 dark:text-neutral-300">
                      {set.count.toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={set.licenseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium text-neutral-700 hover:border-violet-400/60 dark:border-white/12 dark:bg-white/10 dark:text-neutral-200"
                      >
                        <span>{set.license}</span>
                      </a>
                    </td>
                    <td className="max-w-md px-5 py-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      <p className="font-mono text-[11px] text-neutral-800 dark:text-neutral-200">
                        {set.attributionText}
                      </p>
                      {set.modifiedNote && (
                        <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                          {set.modifiedNote}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={set.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
                      >
                        <span>{set.repo}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* License Policy Banner */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Included Permissive Licenses</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Only third-party sets with verified permissive licenses (CC0-1.0, MIT, ISC,
            Apache-2.0, CC BY 4.0) are ingested. CC BY 4.0 sets (Iconsouk Soft 3D, Solar
            Icons) prominently display required author credits and conversion notices.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 dark:bg-amber-500/10">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Excluded Unclear / Restrictive Sets</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            We explicitly exclude repositories with missing license files
            (`jolloficons`, `soft-3d-icons`), external-only terms (`icons8/3d-kit`),
            anti-redistribution asset clauses (`voxel-icon`, `pxlkit`,
            `oneocean-elements-free`), and trademark-restricted or copyleft sets.
          </p>
        </div>
      </div>

      {/* 2D SVG Sources Table */}
      <section aria-labelledby="sources-2d-heading" className="mt-10">
        <h2
          id="sources-2d-heading"
          className="text-xl font-bold tracking-tight text-[#121212] dark:text-white"
        >
          2D Vector SVG Sets ({sets2D.length})
        </h2>

        <div className="mt-4 overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-xs dark:border-white/10 dark:bg-[#141414]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200/80 bg-neutral-50 font-mono text-xs text-neutral-600 uppercase dark:border-white/10 dark:bg-[#111111] dark:text-neutral-400">
                <tr>
                  <th className="px-5 py-3.5">Icon Set</th>
                  <th className="px-5 py-3.5">Icons</th>
                  <th className="px-5 py-3.5">License</th>
                  <th className="px-5 py-3.5">Attribution</th>
                  <th className="px-5 py-3.5">Source Repo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/70 dark:divide-white/10">
                {sets2D.map((set) => (
                  <tr
                    key={set.id}
                    className="transition hover:bg-neutral-50/80 dark:hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#121212] dark:text-white">
                      <Link
                        href={`/icons-2d?set=${encodeURIComponent(set.id)}`}
                        className="hover:text-violet-600 dark:hover:text-violet-300"
                      >
                        {set.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-neutral-600 dark:text-neutral-300">
                      {set.count}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium text-neutral-700 dark:border-white/12 dark:bg-white/10 dark:text-neutral-200">
                        {set.license}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-neutral-600 dark:text-neutral-300">
                      {set.attributionRequired ? (
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          Required
                        </span>
                      ) : (
                        <span>Keep license notice</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <a
                        href={set.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
                      >
                        <span>{set.sourceRepo}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
