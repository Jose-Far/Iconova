import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Box,
  ChevronRight,
  Layers,
  Maximize2,
  Scale,
  Tag,
} from "lucide-react";
import { AttributionBox } from "@/components/AttributionBox";
import { DownloadButton } from "@/components/DownloadButton";
import { FigmaIcon } from "@/components/FigmaIcon";
import { IconsoukPaletteViewer } from "@/components/IconsoukPaletteViewer";
import { RelatedIcons } from "@/components/RelatedIcons";
import { MagneticLink } from "@/components/motion/MagneticButton";
import { ScrollRevealSection } from "@/components/motion/ScrollRevealSection";
import { Detail3DStage } from "@/components/viewer/Detail3DStage";
import { getIconAttributionSnippets } from "@/lib/attribution";
import {
  getVariantLabel,
  getVariantStem,
  normalizeDisplayName,
} from "@/lib/catalog";
import {
  getAllIcons,
  getIconAltText,
  getIconBySlug,
  getIconsBySet,
  getRelated,
} from "@/lib/icons";
import {
  formatCategoryTitle,
  getCategoryMetadata,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";
import { formatFileSize } from "@/lib/viewer/model-metadata";

interface IconDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const icons = getAllIcons();
  const seenSets = new Map<string, number>();
  const sampled: Array<{ slug: string }> = [];

  for (const icon of icons) {
    // Always pre-render Original studio assets + sample of third-party sets to keep builds fast
    const limit = icon.set === "original" ? 50 : 12;
    const count = seenSets.get(icon.set) ?? 0;
    if (count < limit) {
      sampled.push({ slug: icon.slug });
      seenSets.set(icon.set, count + 1);
    }
  }
  return sampled;
}

export async function generateMetadata({
  params,
}: IconDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const icon = getIconBySlug(slug);

  if (!icon) {
    return {
      title: "Icon Not Found",
    };
  }

  const formatSummary = [
    icon.svg ? "SVG" : null,
    "PNG",
    icon.modelUrl ? (icon.modelFormat ?? "GLB").toUpperCase() : null,
  ]
    .filter(Boolean)
    .join(", ");

  const cleanName = normalizeDisplayName(icon.name);
  const title = `Free 3D ${cleanName} Icon (${formatSummary}) | ${SITE_NAME}`;
  const description = `${icon.description ?? `Free ${icon.name} icon`} Download transparent PNG${icon.svg ? ", editable SVG," : ""}${icon.modelUrl ? " and 3D GLB" : ""} from ${SITE_NAME}.`;

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: [...SITE_KEYWORDS, ...icon.tags, `${icon.name} 3D icon`],
    alternates: {
      canonical: `/icons/${icon.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/icons/${icon.slug}`,
      images: [
        {
          url: icon.preview,
          width: 500,
          height: 500,
          alt: getIconAltText(icon.name, icon.style),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [icon.preview],
    },
  };
}

async function IconDetailContent({ params }: IconDetailPageProps) {
  const { slug } = await params;
  const icon = getIconBySlug(slug);

  if (!icon) {
    notFound();
  }

  const cleanName = normalizeDisplayName(icon.name);
  const categoryInfo = getCategoryMetadata(icon.category);
  const related = getRelated(icon, 6);
  const attributionSnippets = getIconAttributionSnippets(icon, `/icons/${icon.slug}`);
  const width = icon.width ?? 2000;
  const height = icon.height ?? 2000;
  const hasPaletteSwitcher =
    Boolean(icon.svgPalettes) && Object.keys(icon.svgPalettes ?? {}).length > 0;
  const variantStem = getVariantStem(icon);
  const siblingVariants =
    icon.set === "3dicons"
      ? getIconsBySet(icon.set).filter((s) => getVariantStem(s) === variantStem)
      : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    name: `Free 3D ${icon.name} Icon`,
    description: icon.description,
    contentUrl: `${SITE_URL}${icon.png}`,
    thumbnailUrl: `${SITE_URL}${icon.preview}`,
    encodingFormat: "image/png",
    width,
    height,
    license: icon.licenseUrl ?? `${SITE_URL}/license`,
    acquireLicensePage: `${SITE_URL}/icons/${icon.slug}`,
    creator: {
      "@type": "Organization",
      name: icon.author ?? SITE_NAME,
      url: icon.sourceUrl ?? SITE_URL,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <li>
            <Link
              href="/"
              className="rounded px-1 py-0.5 transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:hover:text-violet-300"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link
              href="/icons"
              className="rounded px-1 py-0.5 transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:hover:text-violet-300"
            >
              Icons
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link
              href={`/categories/${icon.category}`}
              className="rounded px-1 py-0.5 transition hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:hover:text-violet-300"
            >
              {categoryInfo.name}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li
            aria-current="page"
            className="font-semibold text-slate-900 dark:text-white"
          >
            {icon.name}
          </li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <ScrollRevealSection variant="scale-lift" className="lg:col-span-6">
          {hasPaletteSwitcher && icon.svgPalettes ? (
            <IconsoukPaletteViewer
              slug={icon.slug}
              name={icon.name}
              defaultPalette={icon.defaultPalette ?? "cobalt"}
              defaultPngUrl={icon.png}
              svgPalettes={icon.svgPalettes}
            />
          ) : (
            <Detail3DStage
              previewUrl={icon.preview}
              altText={getIconAltText(icon.name, icon.style)}
              name={icon.name}
              slug={icon.slug}
              modelUrl={icon.modelUrl}
              modelFormat={icon.modelFormat}
              modelSizeBytes={icon.modelSizeBytes}
              author={icon.author}
              license={icon.license}
              attributionText={attributionSnippets.text}
            />
          )}
        </ScrollRevealSection>

        <ScrollRevealSection
          variant="blur"
          delay={0.08}
          className="flex flex-col justify-start lg:col-span-6"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/categories/${icon.category}`}
              className="inline-flex items-center rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:text-violet-300"
            >
              {categoryInfo.name}
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-neutral-700 dark:border-white/12 dark:bg-[#141414] dark:text-neutral-300">
              <Scale className="h-3 w-3 text-violet-500" aria-hidden="true" />
              {icon.license ?? "Attribution Required"}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Added {icon.createdAt}
            </span>
          </div>

          <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {cleanName} Icon
          </h1>

          {siblingVariants.length > 1 && (
            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                Finish:
              </span>
              <div className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] p-1">
                {siblingVariants.map((variant) => {
                  const active = variant.slug === icon.slug;
                  return (
                    <Link
                      key={variant.slug}
                      href={`/icons/${variant.slug}`}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                        active
                          ? "bg-[#0f172a] text-white dark:bg-white dark:text-[#08090e]"
                          : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                      }`}
                    >
                      {getVariantLabel(variant)}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {icon.description && (
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {icon.description}
            </p>
          )}

          {/* Source provenance bar */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-neutral-600 dark:text-neutral-400">
            <span>
              Set:{" "}
              <strong className="text-neutral-900 dark:text-white">
                {icon.set === "original"
                  ? "ICONOVA Original"
                  : icon.set === "3dicons"
                    ? "3dicons"
                    : "Iconsouk Soft 3D"}
              </strong>
            </span>
            {icon.author && (
              <span>
                Creator:{" "}
                <strong className="text-neutral-900 dark:text-white">{icon.author}</strong>
              </span>
            )}
            {icon.sourceUrl && (
              <a
                href={icon.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400"
              >
                <span>Source Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:max-w-lg sm:grid-cols-3">
            <div className="glass-panel flex items-center gap-2.5 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs shadow-xs dark:border-white/10">
              <Maximize2 className="h-4 w-4 text-violet-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {width} × {height}
                </p>
                <p className="text-slate-500 dark:text-slate-400">Transparent PNG</p>
              </div>
            </div>
            <div className="glass-panel flex items-center gap-2.5 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs shadow-xs dark:border-white/10">
              <Layers className="h-4 w-4 text-blue-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {formatCategoryTitle(icon.style || "clay")} Style
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Commercial &amp; Personal
                </p>
              </div>
            </div>
            {icon.modelUrl ? (
              <div className="glass-panel flex items-center gap-2.5 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs shadow-xs dark:border-white/10">
                <Box className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <div>
                  <p className="font-semibold uppercase text-slate-900 dark:text-white">
                    {icon.modelFormat ?? "glb"} Mesh
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {formatFileSize(icon.modelSizeBytes)}
                  </p>
                </div>
              </div>
            ) : (
              icon.dominantColor && (
                <div className="glass-panel flex items-center gap-2.5 rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-xs shadow-xs dark:border-white/10">
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: icon.dominantColor }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-mono font-semibold text-slate-900 dark:text-white">
                      {icon.dominantColor}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">Dominant Hue</p>
                  </div>
                </div>
              )
            )}
          </div>

          {!hasPaletteSwitcher && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <DownloadButton pngUrl={icon.png} slug={icon.slug} name={icon.name} />

              {icon.modelUrl && (
                <DownloadButton
                  fileUrl={icon.modelUrl}
                  fileExtension={icon.modelFormat ?? "glb"}
                  label={`Download ${(icon.modelFormat ?? "glb").toUpperCase()}`}
                  variant="secondary"
                  slug={icon.slug}
                  name={icon.name}
                />
              )}

              {icon.figmaUrl && (
                <MagneticLink
                  href={icon.figmaUrl}
                  external
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-panel inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:text-slate-100 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
                >
                  <FigmaIcon className="h-4 w-4" />
                  <span>Open in Figma</span>
                </MagneticLink>
              )}
            </div>
          )}

          <div className="mt-6">
            <AttributionBox subject={icon} pagePath={`/icons/${icon.slug}`} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              Tags:
            </span>
            {icon.tags.map((tag) => (
              <Link
                key={tag}
                href={`/icons?q=${encodeURIComponent(tag)}`}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-violet-400/60 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-violet-300"
              >
                #{tag}
              </Link>
            ))}
          </div>
        </ScrollRevealSection>
      </div>

      <RelatedIcons icons={related} categorySlug={icon.category} />
    </div>
  );
}

export default function IconDetailPage({ params }: IconDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-900/70" />
        </div>
      }
    >
      <IconDetailContent params={params} />
    </Suspense>
  );
}
