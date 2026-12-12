import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Scale, ShieldAlert } from "lucide-react";
import { get2DSets, getAll2DIcons } from "@/lib/icons-2d";
import { getAllIcons } from "@/lib/icons";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Credits & Open-Source Licenses",
  description: `Full attribution, upstream repositories, and licenses for every 2D and 3D icon set on ${SITE_NAME}.`,
  alternates: {
    canonical: "/credits",
  },
  openGraph: {
    title: `Credits & Licenses | ${SITE_NAME}`,
    description: `Open-source 2D SVG sources and 3D clay license credits.`,
    url: `${SITE_URL}/credits`,
  },
};

export default function CreditsPage() {
  const sets = get2DSets();
  const total2D = getAll2DIcons().length;
  const total3D = getAllIcons().length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
        <Scale className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
        <span>OPEN-SOURCE CREDITS &amp; ATTRIBUTION</span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#121212] sm:text-4xl dark:text-white">
        Icon Sources &amp; Licenses
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
        Every icon in our {total2D.toLocaleString()} 2D SVG catalog and {total3D} 3D clay
        library is listed below with its upstream repository and license terms.
      </p>

      {/* 3D Icons Credit Card */}
      <div className="mt-8 rounded-3xl border border-neutral-200/90 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#141414]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#121212] dark:text-white">
              {SITE_NAME} 3D Clay Icons ({total3D} Icons)
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Free for personal and commercial projects with a visible attribution link.
            </p>
          </div>
          <Link
            href="/license"
            className="rounded-full bg-[#121212] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-[#121212]"
          >
            View 3D License
          </Link>
        </div>
      </div>

      {/* License Policy Banner */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Included Permissive Licenses</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Only sets under MIT, ISC, Apache-2.0, and CC BY 4.0 are imported into the 2D
            library. CC BY 4.0 sets (Solar Icons) clearly show attribution requirements.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 dark:bg-amber-500/10">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Excluded Unclear / Restrictive Sets</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Excluded repos/sets with missing root licenses (`pure-admin-icons`),
            non-standard licenses (`doodle`), trademarked brand logos (`svgl`, `brand`),
            and copyleft/NC licenses (`GPL`, `CC BY-SA`, `CC BY-NC`, `MPL`, `OFL`).
          </p>
        </div>
      </div>

      {/* Sources Table */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-neutral-200/90 bg-white shadow-xs dark:border-white/10 dark:bg-[#141414]">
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
              {sets.map((set) => (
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
    </div>
  );
}
