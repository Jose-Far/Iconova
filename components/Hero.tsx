"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Command, Layers, Search, ShieldCheck, Sparkles } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getIconAltText, type IconItem } from "@/lib/sources";
import { getAttributionHtml } from "@/lib/site";
import { CopyButton } from "./CopyButton";
import { HeroFloatingUniverse } from "./motion/HeroFloatingUniverse";

interface HeroProps {
  iconCount: number;
  setCount: number;
  styleCount: number;
  showcaseIcons: IconItem[];
}

export function Hero({ iconCount, setCount, styleCount, showcaseIcons }: HeroProps) {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const [heroQuery, setHeroQuery] = useState("");
  const attributionHtml = getAttributionHtml();
  const mobilePreviewIcons = showcaseIcons.slice(0, 4);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    router.push(trimmed ? `/icons?q=${encodeURIComponent(trimmed)}` : "/icons");
  };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg)]"
    >
      {/* Subtle Studio Grid & Aurora Glow */}
      <div
        aria-hidden="true"
        className="bg-studio-grid pointer-events-none absolute inset-0 opacity-75"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.22),rgba(56,189,248,0.09)_50%,transparent_75%)] blur-3xl dark:bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.28),rgba(56,189,248,0.12)_50%,transparent_75%)]"
      />

      {/* Desktop interactive floating cluster of real icons; static/hidden fallback on mobile */}
      <HeroFloatingUniverse icons={showcaseIcons} containerRef={sectionRef} />

      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pt-14 pb-14 text-center sm:px-6 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <Badge variant="glass" className="px-3.5 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
            <span>
              {iconCount.toLocaleString()}+ Icons · {setCount} Sets · {styleCount} Styles
            </span>
          </Badge>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="font-display mt-6 text-4xl font-extrabold tracking-tight text-[var(--color-ink)] sm:text-5xl lg:text-6xl lg:leading-[1.05]"
        >
          Premium 3D &amp; Soft Icons
          <span className="mt-1.5 block bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 bg-clip-text text-transparent dark:from-violet-400 dark:via-indigo-300 dark:to-cyan-300">
            for Modern Products
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-ink-muted)] sm:text-lg"
        >
          Self-hosted 3D clay, color, and soft-3D icons paired with 8-palette live SVG
          switching, transparent PNG downloads, and clean per-set attribution.
        </motion.p>

        {/* Hero Search Box */}
        <motion.form
          onSubmit={handleHeroSearch}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel mt-7 flex w-full max-w-xl items-center gap-2 rounded-2xl border p-1.5 shadow-[var(--shadow-elevated)] focus-within:border-violet-500/70"
        >
          <Search
            className="ml-3 h-4 w-4 shrink-0 text-[var(--color-ink-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="hero-search-input" className="sr-only">
            Search 3D and soft icons
          </label>
          <input
            id="hero-search-input"
            type="search"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder="Search rocket, wallet, shield, bear-heart..."
            className="w-full bg-transparent px-2 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("iconova:open-command-palette"))
            }
            title="Open quick palette"
            className="hidden items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--color-ink-muted)] transition hover:text-[var(--color-ink)] sm:inline-flex"
          >
            <Command className="h-3 w-3" aria-hidden="true" />K
          </button>
          <button type="submit" className={buttonClasses("primary", "sm", "shrink-0")}>
            Search
          </button>
        </motion.form>

        {/* Two Primary CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 flex flex-wrap items-center justify-center gap-3"
        >
          <Link href="/icons" className={buttonClasses("primary", "lg")}>
            <span>Explore {iconCount.toLocaleString()}+ Icons</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <Link href="/icons-2d" className={buttonClasses("secondary", "lg")}>
            <Layers className="h-4 w-4 text-violet-500" aria-hidden="true" />
            <span>Open 2D SVG Studio</span>
          </Link>
        </motion.div>

        {/* Static mobile preview strip (shown only on mobile/tablet where floating parallax is off) */}
        <div className="mt-8 grid w-full max-w-sm grid-cols-4 gap-2.5 md:hidden">
          {mobilePreviewIcons.map((icon) => (
            <div
              key={icon.slug}
              className="glass-panel flex aspect-square items-center justify-center rounded-2xl border p-2.5"
              style={{
                boxShadow: `0 10px 24px -10px ${icon.dominantColor || "#8B5CF6"}40`,
              }}
            >
              <Image
                src={icon.preview}
                alt={getIconAltText(icon.name, icon.style)}
                width={120}
                height={120}
                priority
                className="h-full w-full object-contain"
              />
            </div>
          ))}
        </div>

        {/* Attribution & Verification Pills */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--color-ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            Audited CC0 &amp; CC BY 4.0 licenses
          </span>
          <span aria-hidden="true">·</span>
          <div className="inline-flex items-center gap-2">
            <span>Site credit:</span>
            <CopyButton
              text={attributionHtml}
              label="Copy HTML Credit"
              className="!rounded-full !px-3 !py-1 !text-[11px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
