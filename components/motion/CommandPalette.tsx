"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Box,
  Command,
  Copy,
  Moon,
  Search,
  Shapes,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/Toast";
import { useTray } from "@/components/TrayProvider";
import type { IconItem } from "@/lib/icons";
import { EASES, ensureGsapPlugins, gsap } from "@/lib/motion/gsap-config";
import { useReducedMotion } from "@/lib/motion/hooks";
import { CATEGORY_LIST, getAttributionHtml, SITE_NAME } from "@/lib/site";

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  group: "Actions" | "Categories" | "3D Assets";
  iconPreview?: string;
  keywords: string;
  onSelect: () => void;
}

export function CommandPalette({ icons }: { icons: IconItem[] }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const { openInspector } = useTray();
  const reducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullIcons, setFullIcons] = useState<IconItem[]>(icons);

  useEffect(() => {
    if (!open || fullIcons.length > 100) return;
    let active = true;
    fetch("/icons-search-index.json")
      .then((res) => (res.ok ? (res.json() as Promise<IconItem[]>) : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setFullIcons(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fullIcons.length, open]);

  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("iconova:open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("iconova:open-command-palette", onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);

    if (!reducedMotion && backdropRef.current && panelRef.current) {
      ensureGsapPlugins();
      const ctx = gsap.context(() => {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.22, ease: EASES.quartOut },
        );
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, y: -14, scale: 0.96, filter: "blur(6px)" },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.3,
            ease: EASES.expoOut,
            clearProps: "filter",
          },
        );
      });
      return () => {
        window.clearTimeout(focusTimer);
        ctx.revert();
      };
    }

    return () => window.clearTimeout(focusTimer);
  }, [open, reducedMotion]);

  const items = useMemo<CommandItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      setQuery("");
      fn();
    };

    const actionItems: CommandItem[] = [
      {
        id: "act-3d",
        label: "Explore 3D Icon Library",
        subtitle: "Interactive GLB meshes & 2000px PNG assets",
        group: "Actions",
        keywords: "3d icons library browse glb png",
        onSelect: closeAnd(() => router.push("/icons")),
      },
      {
        id: "act-2d",
        label: "Open 2D SVG Studio",
        subtitle: "Customize, copy React TSX, or bulk export SVGs",
        group: "Actions",
        keywords: "2d svg studio react vector",
        onSelect: closeAnd(() => router.push("/icons-2d")),
      },
      {
        id: "act-credit",
        label: `Copy "${SITE_NAME}" Attribution HTML`,
        subtitle: getAttributionHtml(),
        group: "Actions",
        keywords: "copy attribution credit html license",
        onSelect: closeAnd(() => {
          navigator.clipboard?.writeText(getAttributionHtml()).catch(() => {});
          showToast(`Copied ${SITE_NAME} attribution snippet`, "success");
        }),
      },
      {
        id: "act-theme",
        label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Studio Mode`,
        subtitle: "Toggle theme across the entire workspace",
        group: "Actions",
        keywords: "theme dark light mode appearance",
        onSelect: closeAnd(() => toggleTheme()),
      },
    ];

    const categoryItems: CommandItem[] = CATEGORY_LIST.map((cat) => ({
      id: `cat-${cat.slug}`,
      label: `${cat.name} Collection`,
      subtitle: cat.description,
      group: "Categories",
      keywords: `${cat.name} ${cat.slug} category pack`,
      onSelect: closeAnd(() => router.push(`/categories/${cat.slug}`)),
    }));

    const iconItems: CommandItem[] = fullIcons.map((icon) => ({
      id: `icon-${icon.slug}`,
      label: icon.name,
      subtitle: `${icon.category} · ${icon.modelFormat?.toUpperCase() ?? "PNG"} & 1000px PNG`,
      group: "3D Assets",
      iconPreview: icon.preview,
      keywords: `${icon.name} ${icon.slug} ${icon.category} ${icon.tags.join(" ")}`,
      onSelect: closeAnd(() => openInspector(icon)),
    }));

    return [...actionItems, ...categoryItems, ...iconItems];
  }, [fullIcons, openInspector, router, showToast, theme, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    const tokens = q.split(/\s+/).filter(Boolean);
    return items
      .filter((item) => {
        const hay = `${item.label} ${item.subtitle} ${item.keywords}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 14);
  }, [items, query]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  if (!open) {
    return null;
  }

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${SITE_NAME} Command Palette`}
      onClick={() => setOpen(false)}
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-md"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-neutral-200/80 bg-white/95 shadow-2xl shadow-black/30 backdrop-blur-2xl dark:border-white/15 dark:bg-[#121218]/95"
      >
        <div className="flex items-center gap-3 border-b border-neutral-200/80 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-violet-500" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
                );
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filtered.length === 0
                    ? 0
                    : (prev - 1 + filtered.length) % filtered.length,
                );
              } else if (e.key === "Enter" && filtered[safeIndex]) {
                e.preventDefault();
                filtered[safeIndex].onSelect();
              }
            }}
            placeholder={`Search ${SITE_NAME} assets, categories, or commands...`}
            className="w-full bg-transparent text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none dark:text-white dark:placeholder-neutral-500"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:text-neutral-900 dark:border-white/12 dark:text-neutral-400 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
              No matching assets or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul role="listbox" aria-label="Command palette results" className="space-y-1">
              {filtered.map((item, idx) => {
                const active = idx === safeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition ${
                        active
                          ? "bg-violet-500/12 text-[#121212] dark:bg-violet-500/20 dark:text-white"
                          : "text-neutral-700 hover:bg-neutral-100/80 dark:text-neutral-300 dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-200/80 bg-neutral-50 dark:border-white/10 dark:bg-white/5">
                          {item.iconPreview ? (
                            <Image
                              src={item.iconPreview}
                              alt=""
                              width={28}
                              height={28}
                              className="h-7 w-7 object-contain"
                            />
                          ) : item.id === "act-2d" ? (
                            <Shapes
                              className="h-4 w-4 text-cyan-500"
                              aria-hidden="true"
                            />
                          ) : item.id === "act-credit" ? (
                            <Copy
                              className="h-4 w-4 text-emerald-500"
                              aria-hidden="true"
                            />
                          ) : item.id === "act-theme" ? (
                            theme === "dark" ? (
                              <Sun
                                className="h-4 w-4 text-amber-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Moon
                                className="h-4 w-4 text-violet-500"
                                aria-hidden="true"
                              />
                            )
                          ) : item.group === "Categories" ? (
                            <Sparkles
                              className="h-4 w-4 text-violet-500"
                              aria-hidden="true"
                            />
                          ) : (
                            <Box className="h-4 w-4 text-violet-500" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{item.label}</p>
                          <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full border border-neutral-200/80 px-2 py-0.5 font-mono text-[10px] text-neutral-500 dark:border-white/10 dark:text-neutral-400">
                          {item.group}
                        </span>
                        {active && (
                          <ArrowRight
                            className="h-3.5 w-3.5 text-violet-500"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 bg-neutral-50/80 px-4 py-2.5 font-mono text-[11px] text-neutral-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-neutral-400">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Command className="h-3 w-3" aria-hidden="true" />K
          </span>
        </div>
      </div>
    </div>
  );
}
