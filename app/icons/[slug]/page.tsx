import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Box, ChevronRight, Layers, Maximize2, Tag } from "lucide-react";
import { AttributionBox } from "@/components/AttributionBox";
import { DownloadButton } from "@/components/DownloadButton";
import { FigmaIcon } from "@/components/FigmaIcon";
import { RelatedIcons } from "@/components/RelatedIcons";
import { Detail3DStage } from "@/components/viewer/Detail3DStage";
import { getAllIcons, getIconAltText, getIconBySlug, getRelated } from "@/lib/icons";
import { CATEGORIES, getAttributionText, SITE_NAME, SITE_URL } from "@/lib/site";
import { formatFileSize } from "@/lib/viewer/model-metadata";

interface IconDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return getAllIcons().map((icon) => ({ slug: icon.slug }));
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

  const title = `Free 3D ${icon.name} Icon (PNG, Figma) | ${SITE_NAME}`;
  const description = `${icon.description} Download free 2000×2000 transparent PNG with attribution.`;

  return {
    title: {
      absolute: title,
    },
    description,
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
          alt: getIconAltText(icon.name),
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

  const categoryInfo = CATEGORIES[icon.category];
  const related = getRelated(icon, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    name: `Free 3D ${icon.name} Icon`,
    description: icon.description,
    contentUrl: `${SITE_URL}${icon.png}`,
    thumbnailUrl: `${SITE_URL}${icon.preview}`,
    encodingFormat: "image/png",
    width: 2000,
    height: 2000,
    license: `${SITE_URL}/license`,
    acquireLicensePage: `${SITE_URL}/icons/${icon.slug}`,
    creator: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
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
              {categoryInfo?.name ?? icon.category}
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
        <div className="lg:col-span-6">
          <Detail3DStage
            previewUrl={icon.preview}
            altText={getIconAltText(icon.name)}
            name={icon.name}
            slug={icon.slug}
            modelUrl={icon.modelUrl}
            modelFormat={icon.modelFormat}
            modelSizeBytes={icon.modelSizeBytes}
            author={icon.author}
            license={icon.license}
            attributionText={getAttributionText()}
          />
        </div>

        <div className="flex flex-col justify-start lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/categories/${icon.category}`}
              className="inline-flex items-center rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:text-violet-300"
            >
              {categoryInfo?.name ?? icon.category}
            </Link>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Added {icon.createdAt}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {icon.name} 3D Icon
          </h1>

          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {icon.description}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:max-w-lg sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
              <Maximize2 className="h-4 w-4 text-violet-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  2000 × 2000
                </p>
                <p className="text-slate-500 dark:text-slate-400">Transparent PNG</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
              <Layers className="h-4 w-4 text-blue-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  3D Clay Style
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Commercial &amp; Personal
                </p>
              </div>
            </div>
            {icon.modelUrl && (
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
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
            )}
          </div>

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
              <a
                href={icon.figmaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-900 shadow-xs transition hover:-translate-y-0.5 hover:border-violet-400/60 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 motion-reduce:hover:translate-y-0 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-violet-500/60 dark:hover:text-violet-300"
              >
                <FigmaIcon className="h-4 w-4" />
                <span>Open in Figma</span>
              </a>
            )}
          </div>

          <div className="mt-6">
            <AttributionBox title="Copy Attribution Snippet (Required)" />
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
        </div>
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
