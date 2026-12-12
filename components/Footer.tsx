"use client";

import Link from "next/link";
import { ArrowUp, ArrowUpRight, Sparkles } from "lucide-react";
import {
  CATEGORY_LIST,
  FIGMA_FILE_URL,
  getAttributionHtml,
  REQUEST_ICON_URL,
  SITE_COPYRIGHT_YEAR,
  SITE_NAME,
} from "@/lib/site";
import { CopyButton } from "./CopyButton";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const wordmarkRest = SITE_NAME.slice(1).toUpperCase();
  const firstLetter = SITE_NAME.slice(0, 1).toUpperCase();

  return (
    <footer className="mt-auto overflow-hidden border-t border-neutral-200/80 bg-[#F5F5F5] dark:border-white/10 dark:bg-[#0D0D0D]">
      <div className="relative bg-[linear-gradient(to_right,rgba(115,115,115,0.07)_1px,transparent_1px)] bg-[size:80px_100%] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#121212] text-white dark:bg-white dark:text-[#121212]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-base font-bold text-[#121212] dark:text-white">
                    {SITE_NAME}
                  </span>
                </Link>
                <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-neutral-600 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300">
                  v1.0 · FREE WITH CREDIT
                </span>
              </div>

              <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                Crafted 3D clay icons rendered at 2000×2000 transparent PNG—tuned for
                modern product landing pages, apps, and pitch decks.
              </p>

              <div className="mt-5 flex max-w-md items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-white px-3.5 py-2 shadow-xs dark:border-white/12 dark:bg-[#141414]">
                <code className="truncate font-mono text-xs text-neutral-700 dark:text-neutral-300">
                  {getAttributionHtml()}
                </code>
                <CopyButton
                  text={getAttributionHtml()}
                  label="Copy"
                  className="shrink-0 !rounded-xl !px-3 !py-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[#121212] uppercase dark:text-neutral-200">
                  Library
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600 dark:text-neutral-400">
                  <li>
                    <Link
                      href="/icons"
                      className="transition hover:text-[#121212] dark:hover:text-white"
                    >
                      3D Icon Catalog
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/icons-2d"
                      className="transition hover:text-[#121212] dark:hover:text-white"
                    >
                      2D SVG Catalog
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/credits"
                      className="transition hover:text-[#121212] dark:hover:text-white"
                    >
                      Credits &amp; Sources
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[#121212] uppercase dark:text-neutral-200">
                  Categories
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600 dark:text-neutral-400">
                  {CATEGORY_LIST.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="transition hover:text-[#121212] dark:hover:text-white"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[#121212] uppercase dark:text-neutral-200">
                  Resources
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600 dark:text-neutral-400">
                  <li>
                    <Link
                      href="/license"
                      className="transition hover:text-[#121212] dark:hover:text-white"
                    >
                      License &amp; Credit
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      className="transition hover:text-[#121212] dark:hover:text-white"
                    >
                      About
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={REQUEST_ICON_URL}
                      className="inline-flex items-center gap-1 transition hover:text-[#121212] dark:hover:text-white"
                    >
                      <span>Request Icon</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </li>
                  <li>
                    <a
                      href={FIGMA_FILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 transition hover:text-[#121212] dark:hover:text-white"
                    >
                      <span>Figma Library</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Inverted curved studio horizon */}
        <div
          aria-hidden="true"
          className="h-8 w-full rounded-b-[100%] border-b border-neutral-200/80 bg-[#F5F5F5] shadow-[0_14px_30px_-14px_rgba(0,0,0,0.14)] dark:border-white/10 dark:bg-[#0D0D0D] dark:shadow-[0_14px_30px_-14px_rgba(0,0,0,0.8)]"
        />
      </div>

      {/* Oversized Studio Watermark */}
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="flex select-none items-center justify-center overflow-hidden py-4"
        >
          <div className="relative flex items-center font-sans text-[13vw] font-black tracking-tighter text-neutral-300/60 sm:text-[7.2rem] lg:text-[9.5rem] dark:text-white/[0.06]">
            <span className="relative mr-1 inline-flex items-center justify-center border border-dashed border-neutral-400/60 px-2.5 leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(115,115,115,0.45)] dark:border-white/20 dark:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.2)]">
              <span className="absolute -top-4 left-0 font-mono text-[10px] font-medium tracking-normal text-neutral-400 dark:text-neutral-500">
                {firstLetter} · 2000 × 2000
              </span>
              <span className="absolute -top-1 -left-1 h-2 w-2 bg-violet-500" />
              <span className="absolute -top-1 -right-1 h-2 w-2 bg-violet-500" />
              <span className="absolute -bottom-1 -left-1 h-2 w-2 bg-violet-500" />
              <span className="absolute -right-1 -bottom-1 h-2 w-2 bg-violet-500" />
              {firstLetter}
            </span>
            <span>{wordmarkRest}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-4 border-t border-neutral-200/80 pt-6 font-mono text-xs text-neutral-500 sm:flex-row sm:items-center dark:border-white/10 dark:text-neutral-400">
          <p>
            © {SITE_COPYRIGHT_YEAR} {SITE_NAME} · Free for personal &amp; commercial use
            with attribution
          </p>
          <div className="flex items-center gap-4">
            <span>2000×2000 PNG · 500px WebP</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 font-sans text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-white/25 dark:hover:text-white"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
