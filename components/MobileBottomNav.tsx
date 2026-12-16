"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Award, Box, Home, Scale, Search, Shapes } from "lucide-react";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/icons", label: "3D", icon: Box },
  { href: "/icons-2d", label: "2D", icon: Shapes },
  { href: "/credits", label: "Credits", icon: Award },
  { href: "/license", label: "License", icon: Scale },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/icons") {
      return pathname === "/icons" || pathname.startsWith("/icons/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
      {/* Sticky Mobile CTA Strip on Home */}
      {isHome && (
        <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-2xl border border-[var(--color-glass-border)] bg-[var(--color-surface-solid)]/95 px-3 py-2 shadow-lg backdrop-blur-xl">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("iconova:open-command-palette"))
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-medium text-[var(--color-ink-muted)]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick Search</span>
          </button>
          <Link
            href="/icons"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-sm"
          >
            <span>Browse All Icons</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      <nav
        aria-label="Mobile bottom navigation"
        className="glass-panel border-t border-[var(--color-border)]"
      >
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                  active
                    ? "text-[var(--color-ink)]"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-violet-600 dark:text-violet-400" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
