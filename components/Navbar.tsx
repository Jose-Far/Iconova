"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { FIGMA_FILE_URL, SITE_NAME } from "@/lib/site";
import { FigmaIcon } from "./FigmaIcon";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/icons", label: "3D Icons" },
  { href: "/icons-2d", label: "2D Icons" },
  { href: "/categories/startup", label: "Categories" },
  { href: "/credits", label: "Credits" },
  { href: "/license", label: "License" },
];

export function Navbar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/icons") {
      return pathname === "/icons" || pathname.startsWith("/icons/");
    }
    if (href.startsWith("/categories")) {
      return pathname.startsWith("/categories");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-[#F5F5F5]/85 backdrop-blur-md dark:border-white/10 dark:bg-[#0D0D0D]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#121212] text-white shadow-xs transition-transform group-hover:scale-105 dark:bg-white dark:text-[#121212]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-[#121212] dark:text-white">
            {SITE_NAME}
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-neutral-200/90 bg-white/95 p-1 shadow-xs md:flex dark:border-white/12 dark:bg-[#161616]/95"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "bg-[#121212] text-white shadow-xs dark:bg-white dark:text-[#121212]"
                    : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={FIGMA_FILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-800 transition hover:border-neutral-300 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 dark:border-white/12 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-white/25 dark:hover:text-white"
          >
            <FigmaIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Figma</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
