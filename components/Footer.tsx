"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { resolveAssetUrl } from "@/lib/sources";
import {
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

  const wordmark = SITE_NAME.toUpperCase();
  const logoSrc = resolveAssetUrl("/brand/iconova-logo.png");
  const attributionHtml = getAttributionHtml();

  return (
    <footer className="mt-auto overflow-hidden border-t border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
      <div className="bg-studio-grid relative">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
                >
                  <Image
                    src={logoSrc}
                    alt={`${SITE_NAME} logo`}
                    width={32}
                    height={32}
                    className="h-8 w-8 rounded-lg object-cover ring-1 ring-black/10 dark:ring-white/15"
                  />
                  <span className="font-display text-base font-bold text-[var(--color-ink)]">
                    {SITE_NAME}
                  </span>
                </Link>
                <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
                  OPEN DESIGN ECOSYSTEM
                </span>
              </div>

              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {SITE_NAME} curates open-source 3D clay, soft 3D, and 2D vector icons with
                transparent per-set attribution and self-hosted high-res downloads.
              </p>

              <div className="mt-5 flex max-w-md items-center justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2 shadow-xs">
                <code className="truncate font-mono text-xs text-[var(--color-ink-muted)]">
                  {attributionHtml}
                </code>
                <CopyButton
                  text={attributionHtml}
                  label="Copy"
                  className="shrink-0 !rounded-xl !px-3 !py-1.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[var(--color-ink)] uppercase">
                  Library
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[var(--color-ink-muted)]">
                  <li>
                    <Link
                      href="/icons"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      3D &amp; Soft Icons
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/icons-2d"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      2D SVG Studio
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/credits"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      Source Credits
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[var(--color-ink)] uppercase">
                  Categories
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[var(--color-ink-muted)]">
                  {[
                    { slug: "interface", name: "Interface" },
                    { slug: "finance", name: "Finance" },
                    { slug: "communication", name: "Communication" },
                    { slug: "security", name: "Security" },
                  ].map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="transition hover:text-[var(--color-ink)]"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xs font-semibold tracking-wider text-[var(--color-ink)] uppercase">
                  Legal &amp; Links
                </h2>
                <ul className="mt-3.5 space-y-2.5 text-sm text-[var(--color-ink-muted)]">
                  <li>
                    <Link
                      href="/license"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      License Terms
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/credits"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      Open-Source Credits
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/about"
                      className="transition hover:text-[var(--color-ink)]"
                    >
                      About
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={REQUEST_ICON_URL}
                      className="inline-flex items-center gap-1 transition hover:text-[var(--color-ink)]"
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
                      className="inline-flex items-center gap-1 transition hover:text-[var(--color-ink)]"
                    >
                      <span>Figma Community</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-6">
            <p className="text-xs text-[var(--color-ink-muted)]">
              © {SITE_COPYRIGHT_YEAR} {SITE_NAME}. Self-hosted WebP/PNG previews &amp;
              per-set verified attribution.
            </p>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] transition hover:border-violet-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to top</span>
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="font-display pointer-events-none select-none overflow-hidden px-4 pb-3 text-center text-[clamp(3.6rem,15vw,13.5rem)] leading-[0.82] font-black tracking-tighter text-slate-900/[0.04] dark:text-white/[0.04]"
        >
          {wordmark}
        </div>
      </div>
    </footer>
  );
}
