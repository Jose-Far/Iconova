/**
 * ICONOVA Premium Cursor — state & theme definitions.
 *
 * Everything in this module is framework-free so it can be shared by the
 * GSAP engine, the particle renderer, and React land alike.
 */

export const CURSOR_MODES = [
  "default",
  "button",
  "card",
  "download",
  "viewer",
  "search",
  "external",
] as const;

export type CursorMode = (typeof CURSOR_MODES)[number];

export type CursorThemeName =
  | "violet"
  | "cyan"
  | "blue"
  | "orange"
  | "emerald"
  | "rose"
  | "neutral";

export interface CursorTheme {
  name: CursorThemeName;
  /** Primary accent used by the cursor core. */
  accent: string;
  /** Secondary accent used by the aura and particles. */
  secondary: string;
}

export const CURSOR_THEMES: Record<CursorThemeName, CursorTheme> = {
  violet: { name: "violet", accent: "#a78bfa", secondary: "#38bdf8" },
  cyan: { name: "cyan", accent: "#22d3ee", secondary: "#818cf8" },
  blue: { name: "blue", accent: "#60a5fa", secondary: "#c084fc" },
  orange: { name: "orange", accent: "#fb923c", secondary: "#f472b6" },
  emerald: { name: "emerald", accent: "#34d399", secondary: "#22d3ee" },
  rose: { name: "rose", accent: "#fb7185", secondary: "#e879f9" },
  neutral: { name: "neutral", accent: "#e4e4e7", secondary: "#a1a1aa" },
};

export const DEFAULT_CURSOR_THEME: CursorThemeName = "violet";

export interface CursorModeSpec {
  /** Label rendered inside the ring. Empty string = unlabeled. */
  label: string;
  /** Morph target dimensions in CSS pixels. */
  width: number;
  height: number;
  radius: number;
  /** Enables magnetic pull toward the centre of the hovered element. */
  magnetic: boolean;
  /** 0 – 1, intentionally restrained for luxury feel. */
  magneticStrength: number;
  showDot: boolean;
  /** Shows the orbit reticle used inside the 3D viewer. */
  orbit: boolean;
  /** Particle emission weight while hovering this state. */
  particleWeight: number;
}

export const CURSOR_MODE_SPECS: Record<CursorMode, CursorModeSpec> = {
  default: {
    label: "",
    width: 28,
    height: 28,
    radius: 999,
    magnetic: false,
    magneticStrength: 0,
    showDot: true,
    orbit: false,
    particleWeight: 0,
  },
  button: {
    label: "OPEN",
    width: 72,
    height: 72,
    radius: 999,
    magnetic: true,
    magneticStrength: 0.26,
    showDot: false,
    orbit: false,
    particleWeight: 0.18,
  },
  card: {
    label: "EXPLORE",
    width: 108,
    height: 38,
    radius: 14,
    magnetic: false,
    magneticStrength: 0,
    showDot: false,
    orbit: false,
    particleWeight: 1,
  },
  download: {
    label: "DOWNLOAD",
    width: 96,
    height: 96,
    radius: 30,
    magnetic: true,
    magneticStrength: 0.2,
    showDot: false,
    orbit: false,
    particleWeight: 0.5,
  },
  viewer: {
    label: "DRAG",
    width: 120,
    height: 120,
    radius: 999,
    magnetic: false,
    magneticStrength: 0,
    showDot: true,
    orbit: true,
    particleWeight: 0.22,
  },
  search: {
    label: "SEARCH",
    width: 112,
    height: 40,
    radius: 999,
    magnetic: false,
    magneticStrength: 0,
    showDot: false,
    orbit: false,
    particleWeight: 0.1,
  },
  external: {
    label: "VISIT",
    width: 86,
    height: 40,
    radius: 999,
    magnetic: true,
    magneticStrength: 0.22,
    showDot: false,
    orbit: false,
    particleWeight: 0.14,
  },
};

/** Cursor theme mapping for ICONOVA categories. */
export const CATEGORY_CURSOR_THEME: Record<string, CursorThemeName> = {
  startup: "violet",
  security: "blue",
  communication: "rose",
  finance: "emerald",
};

export interface CursorTargetContext {
  mode: CursorMode;
  /** Element that owns this cursor mode (used for magnetism). */
  element: HTMLElement | null;
  theme: CursorThemeName | null;
  label: string | null;
}

const MODE_SET = new Set<string>(CURSOR_MODES);
const THEME_SET = new Set<string>(Object.keys(CURSOR_THEMES));

function isCursorMode(value: string | undefined): value is CursorMode {
  return value != null && MODE_SET.has(value);
}

export function isCursorTheme(value: string | null | undefined): value is CursorThemeName {
  return value != null && THEME_SET.has(value);
}

export function resolveCursorTheme(
  value: string | null | undefined,
  fallback: CursorThemeName = DEFAULT_CURSOR_THEME,
): CursorThemeName {
  return isCursorTheme(value) ? value : fallback;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "").trim();
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  const int = Number.parseInt(full, 16);
  if (!Number.isFinite(int)) return [139, 92, 246];

  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

/**
 * Context resolution happens on every pointer target change, so results are
 * memoised per element. Mousemove inside the same node is completely free.
 */
const contextCache = new WeakMap<Element, CursorTargetContext>();

export function resolveCursorTarget(target: EventTarget | null): CursorTargetContext {
  if (!(target instanceof Element)) {
    return {
      mode: "default",
      element: null,
      theme: DEFAULT_CURSOR_THEME,
      label: null,
    };
  }

  const cached = contextCache.get(target);
  if (cached) return cached;

  const tagged = target.closest<HTMLElement>("[data-cursor]");
  const themeEl = target.closest<HTMLElement>("[data-cursor-theme]");
  const theme = isCursorTheme(themeEl?.dataset.cursorTheme)
    ? (themeEl!.dataset.cursorTheme as CursorThemeName)
    : DEFAULT_CURSOR_THEME;

  let mode: CursorMode = "default";
  let element: HTMLElement | null = null;
  let label: string | null = null;

  if (tagged) {
    const raw = tagged.dataset.cursor;
    if (raw === "link") {
      mode = "button";
      element = tagged;
    } else if (isCursorMode(raw)) {
      mode = raw;
      element = raw === "default" ? null : tagged;
    }
    label = tagged.dataset.cursorLabel?.trim() || null;
  } else {
    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (anchor) {
      const href = anchor.getAttribute("href") ?? "";
      const external =
        anchor.target === "_blank" ||
        anchor.rel.includes("external") ||
        /^https?:\/\//i.test(href);
      mode = external ? "external" : "button";
      element = anchor;
    } else {
      const button = target.closest<HTMLElement>(
        "button, [role='button'], [role='menuitem'], summary",
      );
      if (button) {
        mode = "button";
        element = button;
      } else {
        const input = target.closest<HTMLElement>(
          "input, textarea, select, [role='searchbox'], [contenteditable='true']",
        );
        if (input) {
          mode = "search";
          element = input;
        }
      }
    }
  }

  if (label && !tagged) label = null;

  const context: CursorTargetContext = { mode, element, theme, label };
  contextCache.set(target, context);
  return context;
}
