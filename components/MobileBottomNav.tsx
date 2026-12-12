"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Box, Home, Scale, Shapes } from "lucide-react";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/icons", label: "3D Icons", icon: Box },
  { href: "/icons-2d", label: "2D Icons", icon: Shapes },
  { href: "/credits", label: "Credits", icon: Award },
  { href: "/license", label: "License", icon: Scale },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/icons") {
      return pathname === "/icons" || pathname.startsWith("/icons/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200/90 bg-white/95 backdrop-blur-lg md:hidden dark:border-white/10 dark:bg-[#121212]/95"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
                active
                  ? "text-[#121212] dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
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
  );
}
