import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight, Scale, Tag } from "lucide-react";
import { Bulk2DTray } from "@/components/Bulk2DTray";
import { CopyButton } from "@/components/CopyButton";
import { SvgStudioEditor } from "@/components/SvgStudioEditor";
import {
  get2DIconBySlug,
  get2DSetById,
  getAll2DIcons,
  getRelated2DIcons,
  read2DSvgContent,
} from "@/lib/icons-2d";
import { SITE_KEYWORDS, SITE_NAME, SITE_URL } from "@/lib/site";

interface Icon2DDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const icons = getAll2DIcons();
  const seenSets = new Map<string, number>();
  const sampled: Array<{ slug: string }> = [];

  for (const icon of icons) {
    const count = seenSets.get(icon.set) ?? 0;
    if (count < 10) {
      sampled.push({ slug: icon.slug });
      seenSets.set(icon.set, count + 1);
    }
  }
  return sampled;
}

export async function generateMetadata({
  params,
}: Icon2DDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const icon = get2DIconBySlug(slug);

  if (!icon) {
    return { title: "2D Icon Not Found" };
  }

  const setInfo = get2DSetById(icon.set);
  const setName = setInfo?.name ?? icon.set;
  const title = `Free 2D ${icon.name} SVG Icon (${setName}) | ${SITE_NAME}`;
  const description = `Customize, copy React TSX/JSX, or download ${icon.name} 2D icon from ${setName} (${icon.license}) in SVG, PNG, or WebP.`;

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: [...SITE_KEYWORDS, ...icon.tags, `${icon.name} SVG icon`, setName],
    alternates: {
      canonical: `/icons-2d/${icon.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/icons-2d/${icon.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function Icon2DDetailContent({ params }: Icon2DDetailPageProps) {
  const { slug } = await params;
  const icon = get2DIconBySlug(slug);

  if (!icon) {
    notFound();
  }

  const setInfo = get2DSetById(icon.set);
  const setName = setInfo?.name ?? icon.set;
  const svgContent = read2DSvgContent(icon);
  const related = getRelated2DIcons(icon, 12);
  const creditText = `${icon.name} icon from ${setName} (${icon.license}) — ${icon.sourceUrl}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <li>
            <Link href="/" className="hover:text-violet-600 dark:hover:text-violet-300">
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link
              href="/icons-2d"
              className="hover:text-violet-600 dark:hover:text-violet-300"
            >
              2D Icons
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link
              href={`/icons-2d?set=${encodeURIComponent(icon.set)}`}
              className="hover:text-violet-600 dark:hover:text-violet-300"
            >
              {setName}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li
            aria-current="page"
            className="font-semibold text-[#121212] dark:text-white"
          >
            {icon.name}
          </li>
        </ol>
      </nav>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/icons-2d?set=${encodeURIComponent(icon.set)}`}
              className="rounded-full border border-neutral-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-neutral-700 transition hover:border-violet-400/60 dark:border-white/12 dark:bg-[#161616] dark:text-neutral-200"
            >
              {setName}
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Scale className="h-3 w-3" aria-hidden="true" />
              {icon.license}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#121212] sm:text-4xl dark:text-white">
            {icon.name} Icon Studio
          </h1>
        </div>

        {icon.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            {icon.tags.slice(0, 6).map((tag) => (
              <Link
                key={tag}
                href={`/icons-2d?q=${encodeURIComponent(tag)}`}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-600 transition hover:border-violet-400/60 hover:text-violet-600 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300 dark:hover:text-violet-300"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </div>

      <SvgStudioEditor
        slug={icon.slug}
        name={icon.name}
        setId={icon.set}
        setName={setName}
        svgPath={icon.svgPath}
        initialSvg={svgContent}
        license={icon.license}
        sourceUrl={icon.sourceUrl}
        attributionRequired={setInfo?.attributionRequired ?? false}
      />

      {/* Original License & Source Repo Credit */}
      <div className="mt-8 rounded-2xl border border-neutral-200/90 bg-white p-5 dark:border-white/10 dark:bg-[#141414]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#121212] dark:text-white">
              Original License &amp; Source Credit
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              Licensed under{" "}
              <span className="font-mono font-semibold text-[#121212] dark:text-white">
                {icon.license}
              </span>{" "}
              by{" "}
              <a
                href={icon.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-violet-600 underline decoration-violet-500/40 underline-offset-2 hover:text-violet-500 dark:text-violet-400"
              >
                <span>{setName}</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
              .{" "}
              {setInfo?.attributionRequired
                ? "Attribution is required by this license."
                : "Retain original license notice when redistributing."}{" "}
              See all sources on{" "}
              <Link
                href="/credits"
                className="font-semibold text-violet-600 underline decoration-violet-500/40 underline-offset-2 dark:text-violet-400"
              >
                /credits
              </Link>
              .
            </p>
          </div>
          <CopyButton
            text={creditText}
            label="Copy Credit"
            toastMessage="Source credit copied"
          />
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-2d-heading" className="mt-16">
          <div className="mb-5 flex items-center justify-between">
            <h2
              id="related-2d-heading"
              className="text-xl font-bold text-[#121212] dark:text-white"
            >
              More from {setName}
            </h2>
            <Link
              href={`/icons-2d?set=${encodeURIComponent(icon.set)}`}
              className="text-xs font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
            >
              View set →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/icons-2d/${item.slug}`}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200/90 bg-white p-4 text-[#121212] transition hover:border-violet-400/70 dark:border-white/10 dark:bg-[#141414] dark:text-neutral-100"
              >
                <span
                  aria-hidden="true"
                  style={{
                    WebkitMaskImage: `url("${item.svgPath}")`,
                    maskImage: `url("${item.svgPath}")`,
                    WebkitMaskRepeat: "no-repeat",
                    maskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                    maskPosition: "center",
                    WebkitMaskSize: "contain",
                    maskSize: "contain",
                  }}
                  className="block h-7 w-7 bg-current transition-transform group-hover:scale-110"
                />
                <span className="w-full truncate text-center text-xs font-semibold">
                  {item.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Bulk2DTray />
    </div>
  );
}

export default function Icon2DDetailPage({ params }: Icon2DDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-3xl bg-neutral-200/70 dark:bg-white/5" />
        </div>
      }
    >
      <Icon2DDetailContent params={params} />
    </Suspense>
  );
}
