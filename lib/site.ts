/**
 * Central site configuration for ICONOVA.
 * Reads SITE_URL / NEXT_PUBLIC_SITE_URL dynamically from environment variables.
 */
function resolveSiteUrl(): string {
  const explicit =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  return (explicit || "http://localhost:3000").replace(/\/+$/, "");
}

function deriveContactEmail(siteUrl: string): string {
  if (process.env.NEXT_PUBLIC_CONTACT_EMAIL) {
    return process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  }
  try {
    const host = new URL(siteUrl).hostname.replace(/^www\./, "");
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `hello@${host}`;
    }
  } catch {
    // Ignore invalid URL
  }
  return "hello@example.com";
}

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "ICONOVA";
export const SITE_TITLE =
  "ICONOVA – Premium Free 3D & 2D Icons for Designers and Developers";
export const SITE_URL = resolveSiteUrl();
export const SITE_DESCRIPTION =
  "Explore ICONOVA's growing library of premium-quality 3D clay icons, soft 3D icons, 2D icons, PNG assets, and design resources for modern apps, startups, websites, and presentations.";
export const SITE_TAGLINE =
  "Modern design resources—premium 3D clay icons, soft 3D vectors, 2D icons, and creative assets for teams and creators.";
export const SITE_KEYWORDS = [
  "3D icons",
  "clay icons",
  "soft 3D icons",
  "PNG icons",
  "free icons",
  "design assets",
  "startup icons",
  "UI resources",
  "Figma assets",
  "icon library",
  "ICONOVA",
];
export const SITE_COPYRIGHT_YEAR = 2026;
export const CONTACT_EMAIL = deriveContactEmail(SITE_URL);
export const FIGMA_FILE_URL = "https://www.figma.com/community";
export const REQUEST_ICON_URL = "/about#request-icon";

export function normalizeSiteDomain(value?: string): string {
  if (!value) return "";
  return value.replace(/https?:\/\/iconova\.com/gi, SITE_URL);
}

export function getAttributionHtml(): string {
  return `<a href="${SITE_URL}">Icons by ${SITE_NAME}</a>`;
}

export function getAttributionText(): string {
  return `Icons by ${SITE_NAME} - ${SITE_URL}`;
}

export type CoreCategorySlug = "startup" | "security" | "communication" | "finance";
export type CategorySlug = string;

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  description: string;
  accentGradient: string;
}

export const CATEGORIES: Record<CoreCategorySlug, CategoryInfo> = {
  startup: {
    slug: "startup",
    name: "Startup",
    description:
      "Launch-ready 3D clay icons and visual assets for product launches, SaaS landing pages, pitch decks, and engineering workflows.",
    accentGradient: "from-violet-500/20 to-indigo-500/20",
  },
  security: {
    slug: "security",
    name: "Security",
    description:
      "Trust-building 3D icons and UI resources for authentication flows, privacy policies, encryption badges, and security tools.",
    accentGradient: "from-indigo-500/20 to-sky-500/20",
  },
  communication: {
    slug: "communication",
    name: "Communication",
    description:
      "Expressive 3D icons and creative assets for messaging apps, notification centers, cloud sync, media sharing, and social UI.",
    accentGradient: "from-purple-500/20 to-pink-500/20",
  },
  finance: {
    slug: "finance",
    name: "Finance",
    description:
      "Polished 3D icons and design assets for digital wallets, payment checkouts, revenue charts, and fintech dashboards.",
    accentGradient: "from-blue-500/20 to-cyan-500/20",
  },
};

export const CATEGORY_LIST: CategoryInfo[] = Object.values(CATEGORIES);

const DYNAMIC_ACCENTS = [
  "from-violet-500/20 to-indigo-500/20",
  "from-blue-500/20 to-cyan-500/20",
  "from-purple-500/20 to-pink-500/20",
  "from-emerald-500/20 to-teal-500/20",
];

export function formatCategoryTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getCategoryMetadata(slug: string): CategoryInfo {
  if (slug in CATEGORIES) {
    return CATEGORIES[slug as CoreCategorySlug];
  }
  const name = formatCategoryTitle(slug);
  const hash = slug.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    slug,
    name,
    description: `Curated ${name.toLowerCase()} 3D & soft-3D design assets and icons on ${SITE_NAME}.`,
    accentGradient: DYNAMIC_ACCENTS[hash % DYNAMIC_ACCENTS.length],
  };
}
