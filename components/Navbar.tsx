"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command, Search } from "lucide-react";
import { resolveAssetUrl } from "@/lib/sources";
import { FIGMA_FILE_URL, SITE_NAME } from "@/lib/site";
import { FigmaIcon } from "./FigmaIcon";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/icons", label: "3D Icons" },
  { href: "/icons-2d", label: "2D Studio" },
  { href: "/credits", label: "Credits" },
  { href: "/license", label: "License" },
];

export function Navbar() {
  const pathname = usePathname();
  const logoSrc = resolveAssetUrl("/brand/iconova-logo.png");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/icons") {
      return pathname === "/icons" || pathname.startsWith("/icons/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="glass-panel sticky top-0 z-40 border-b border-[var(--color-border)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
        >
          <Image
            src={logoSrc}
            alt={`${SITE_NAME} logo`}
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-xl object-cover shadow-xs ring-1 ring-black/10 transition-transform duration-200 group-hover:scale-105 dark:ring-white/15"
          />
          <span className="font-display text-base font-bold tracking-tight text-[var(--color-ink)]">
            {SITE_NAME}
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] p-1 shadow-xs md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "bg-[#0f172a] text-white shadow-xs dark:bg-white dark:text-[#08090e]"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("iconova:open-command-palette"))
            }
            aria-label="Open search palette (Ctrl+K or Cmd+K)"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3.5 text-xs font-medium text-[var(--color-ink-muted)] transition hover:border-violet-400/60 hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Search icons...</span>
            <kbd className="hidden items-center gap-0.5 rounded-md border border-[var(--color-border)] bg-black/5 px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-ink-muted)] md:inline-flex dark:bg-white/10">
              <Command className="h-2.5 w-2.5" aria-hidden="true" />K
            </kbd>
          </button>

          <a
            href={FIGMA_FILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-solid)] px-3.5 text-xs font-semibold text-[var(--color-ink)] transition hover:border-violet-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 sm:inline-flex"
          >
            <FigmaIcon className="h-3.5 w-3.5" />
            <span>Figma</span>
          </a>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
