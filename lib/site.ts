/**
 * Central site configuration.
 * Update SITE_NAME, SITE_URL, and links here to rebrand the entire site.
 */
export const SITE_NAME = "ClayDrop";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://claydrop.com";
export const SITE_DESCRIPTION =
  "Free 3D clay icons for personal and commercial projects. Browse, search, and download crisp 2000×2000 transparent PNGs with simple attribution.";
export const SITE_TAGLINE = "Soft 3D clay icons, crafted for modern interfaces.";
export const SITE_COPYRIGHT_YEAR = 2026;
export const CONTACT_EMAIL = "hello@claydrop.com";
export const FIGMA_FILE_URL = "https://www.figma.com/community";
export const REQUEST_ICON_URL = "/about#request-icon";

export function getAttributionHtml(): string {
  return `<a href="${SITE_URL}">3D icons by ${SITE_NAME}</a>`;
}

export function getAttributionText(): string {
  return `3D icons by ${SITE_NAME} - ${SITE_URL}`;
}

export type CategorySlug = "startup" | "security" | "communication" | "finance";

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  description: string;
  accentGradient: string;
}

export const CATEGORIES: Record<CategorySlug, CategoryInfo> = {
  startup: {
    slug: "startup",
    name: "Startup",
    description:
      "Launch-ready 3D clay icons for product launches, SaaS landing pages, pitch decks, and engineering workflows.",
    accentGradient: "from-violet-500/20 to-indigo-500/20",
  },
  security: {
    slug: "security",
    name: "Security",
    description:
      "Trust-building 3D clay icons for authentication flows, privacy policies, encryption badges, and security tools.",
    accentGradient: "from-indigo-500/20 to-sky-500/20",
  },
  communication: {
    slug: "communication",
    name: "Communication",
    description:
      "Expressive 3D clay icons for messaging apps, notification centers, cloud sync, media sharing, and social UI.",
    accentGradient: "from-purple-500/20 to-pink-500/20",
  },
  finance: {
    slug: "finance",
    name: "Finance",
    description:
      "Polished 3D clay icons for digital wallets, payment checkouts, revenue charts, and fintech dashboards.",
    accentGradient: "from-blue-500/20 to-cyan-500/20",
  },
};

export const CATEGORY_LIST: CategoryInfo[] = Object.values(CATEGORIES);
