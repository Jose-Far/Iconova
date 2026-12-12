"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, Layers, Maximize2, ShieldCheck, Sparkles } from "lucide-react";
import { getIconAltText, type IconItem } from "@/lib/icons";
import { FIGMA_FILE_URL, getAttributionHtml } from "@/lib/site";
import { CopyButton } from "./CopyButton";
import { FigmaIcon } from "./FigmaIcon";
import { useTray } from "./TrayProvider";

interface HeroProps {
  iconCount: number;
  categoryCount: number;
  showcaseIcons: IconItem[];
}

export function Hero({ iconCount, categoryCount, showcaseIcons }: HeroProps) {
  const { openInspector } = useTray();
  const attributionHtml = getAttributionHtml();

  const stats = [
    {
      value: `${iconCount}`,
      label: "3D Clay Icons",
      detail: "Handcrafted renders",
      icon: Sparkles,
    },
    {
      value: "2000px",
      label: "Transparent PNG",
      detail: "Crisp retina assets",
      icon: Maximize2,
    },
    {
      value: `${categoryCount}`,
      label: "Curated Packs",
      detail: "One-click ZIP export",
      icon: Layers,
    },
    {
      value: "100%",
      label: "Free with Credit",
      detail: "Personal & commercial",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#F5F5F5] dark:bg-[#0D0D0D]">
      {/* Vector studio grid with vertical fade */}
      <div
        aria-hidden="true"
        className="bg-studio-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-80 max-w-3xl rounded-full bg-gradient-to-r from-violet-600/15 via-indigo-500/10 to-blue-500/15 blur-3xl dark:from-violet-600/20 dark:to-blue-500/20"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-12 sm:px-6 sm:pt-16 lg:px-8">
        {/* Three vector-framed 3D clay preview boxes */}
        <div className="mx-auto flex max-w-xl items-center justify-center gap-4 sm:gap-6">
          {showcaseIcons.slice(0, 3).map((icon, index) => (
            <button
              key={icon.slug}
              type="button"
              onClick={() => openInspector(icon)}
              aria-label={`Preview ${icon.name} 3D icon`}
              className={`group relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white/90 p-2.5 shadow-sm transition hover:-translate-y-1 hover:border-violet-500/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 sm:h-24 sm:w-24 dark:border-white/15 dark:bg-[#141414]/90 ${
                index === 1 ? "-translate-y-2 scale-105" : ""
              }`}
            >
              <span className="absolute -top-1 -left-1 h-2 w-2 rounded-xs bg-violet-500 opacity-75" />
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-xs bg-violet-500 opacity-75" />
              <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-xs bg-violet-500 opacity-75" />
              <span className="absolute -right-1 -bottom-1 h-2 w-2 rounded-xs bg-violet-500 opacity-75" />
              <Image
                src={icon.preview}
                alt={getIconAltText(icon.name)}
                width={500}
                height={500}
                priority
                className="h-full w-full object-contain transition-transform group-hover:scale-105"
              />
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                {icon.name}
              </span>
            </button>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1 font-mono text-[11px] font-medium tracking-wide text-neutral-700 shadow-xs dark:border-white/12 dark:bg-[#161616] dark:text-neutral-300">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-500 to-blue-500" />
            <span>V1.0 · 3D CLAY · FREE WITH ATTRIBUTION</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#121212] sm:text-5xl lg:text-6xl dark:text-white">
            Free 3D Icons for{" "}
            <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-blue-400">
              Your Next Project
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
            Preview, batch-bundle, and download crisp 2000×2000 transparent 3D clay PNGs.
            Free for personal and commercial apps—just add a simple credit link.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#icon-catalog"
              className="inline-flex items-center gap-2 rounded-full bg-[#121212] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:bg-white dark:text-[#121212] dark:hover:bg-neutral-200"
            >
              <span>Browse {iconCount} Icons</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>

            <a
              href={FIGMA_FILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-[#121212] shadow-xs transition hover:-translate-y-0.5 hover:border-neutral-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/15 dark:bg-[#161616] dark:text-white dark:hover:border-white/30"
            >
              <FigmaIcon className="h-4 w-4" />
              <span>Get Figma File</span>
            </a>

            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white py-1.5 pr-1.5 pl-4 shadow-xs dark:border-white/15 dark:bg-[#141414]">
              <code className="max-w-[200px] truncate font-mono text-xs text-neutral-600 sm:max-w-xs dark:text-neutral-300">
                {attributionHtml}
              </code>
              <CopyButton
                text={attributionHtml}
                label="Copy credit"
                className="!rounded-full !px-3 !py-1.5"
              />
            </div>
          </div>

          <div className="mt-5 flex justify-center">
            <Link
              href="/icons"
              className="font-mono text-xs text-neutral-500 underline decoration-neutral-400/50 underline-offset-4 transition hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
            >
              Open full-screen catalog →
            </Link>
          </div>
        </div>
      </div>

      {/* Curved horizon shadow divider */}
      <div
        aria-hidden="true"
        className="mx-auto h-10 w-full rounded-t-[100%] border-t border-neutral-200/90 bg-white/70 shadow-[0_-12px_30px_-14px_rgba(0,0,0,0.12)] dark:border-white/10 dark:bg-[#111111] dark:shadow-[0_-12px_30px_-14px_rgba(0,0,0,0.85)]"
      />

      {/* 4-Card Stats Row */}
      <div className="border-b border-neutral-200/80 bg-white/70 pb-12 dark:border-white/10 dark:bg-[#111111]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 sm:gap-5">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#161616]"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-violet-600 dark:border-white/10 dark:bg-white/5 dark:text-violet-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-4 text-2xl font-extrabold tracking-tight text-[#121212] sm:text-3xl dark:text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    {stat.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
