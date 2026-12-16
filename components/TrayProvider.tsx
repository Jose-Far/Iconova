"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { IconItem } from "@/lib/icons";

const TRAY_STORAGE_KEY = "iconova-batch-tray";
const trayListeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSlugs: string[] = [];

function getTraySnapshot(): string[] {
  if (typeof window === "undefined") return cachedSlugs;
  try {
    const raw = window.localStorage.getItem(TRAY_STORAGE_KEY);
    if (raw === cachedRaw) return cachedSlugs;
    cachedRaw = raw;
    if (!raw) {
      cachedSlugs = [];
      return cachedSlugs;
    }
    const parsed: unknown = JSON.parse(raw);
    cachedSlugs = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
    return cachedSlugs;
  } catch {
    return [];
  }
}

const SERVER_EMPTY: string[] = [];

function getServerTraySnapshot(): string[] {
  return SERVER_EMPTY;
}

function subscribeTray(callback: () => void) {
  trayListeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === TRAY_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    trayListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function writeTraySlugs(slugs: string[]) {
  const serialized = JSON.stringify(slugs);
  cachedRaw = serialized;
  cachedSlugs = slugs;
  try {
    window.localStorage.setItem(TRAY_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage write errors.
  }
  trayListeners.forEach((listener) => listener());
}

interface TrayContextValue {
  traySlugs: string[];
  trayIcons: IconItem[];
  isInTray: (slug: string) => boolean;
  toggleTray: (slug: string) => void;
  addToTray: (slug: string) => void;
  removeFromTray: (slug: string) => void;
  clearTray: () => void;
  inspectedIcon: IconItem | null;
  openInspector: (icon: IconItem) => void;
  closeInspector: () => void;
}

const TrayContext = createContext<TrayContextValue | null>(null);

export function TrayProvider({
  children,
  allIcons,
}: {
  children: ReactNode;
  allIcons: IconItem[];
}) {
  const traySlugs = useSyncExternalStore(
    subscribeTray,
    getTraySnapshot,
    getServerTraySnapshot,
  );
  const [inspectedIcon, setInspectedIcon] = useState<IconItem | null>(null);
  const [fullCatalog, setFullCatalog] = useState<IconItem[]>(allIcons);

  useEffect(() => {
    let active = true;
    fetch("/icons-search-index.json")
      .then((res) => (res.ok ? (res.json() as Promise<IconItem[]>) : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setFullCatalog(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const iconMap = useMemo(() => {
    const map = new Map<string, IconItem>();
    for (const icon of fullCatalog) {
      map.set(icon.slug, icon);
    }
    return map;
  }, [fullCatalog]);

  const trayIcons = useMemo(
    () =>
      traySlugs
        .map((slug) => iconMap.get(slug))
        .filter((item): item is IconItem => Boolean(item)),
    [iconMap, traySlugs],
  );

  const isInTray = useCallback((slug: string) => traySlugs.includes(slug), [traySlugs]);

  const toggleTray = useCallback((slug: string) => {
    const current = getTraySnapshot();
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug];
    writeTraySlugs(next);
  }, []);

  const addToTray = useCallback((slug: string) => {
    const current = getTraySnapshot();
    if (!current.includes(slug)) {
      writeTraySlugs([...current, slug]);
    }
  }, []);

  const removeFromTray = useCallback((slug: string) => {
    const current = getTraySnapshot();
    writeTraySlugs(current.filter((item) => item !== slug));
  }, []);

  const clearTray = useCallback(() => {
    writeTraySlugs([]);
  }, []);

  const openInspector = useCallback((icon: IconItem) => {
    setInspectedIcon(icon);
  }, []);

  const closeInspector = useCallback(() => {
    setInspectedIcon(null);
  }, []);

  return (
    <TrayContext.Provider
      value={{
        traySlugs,
        trayIcons,
        isInTray,
        toggleTray,
        addToTray,
        removeFromTray,
        clearTray,
        inspectedIcon,
        openInspector,
        closeInspector,
      }}
    >
      {children}
    </TrayContext.Provider>
  );
}

export function useTray(): TrayContextValue {
  const ctx = useContext(TrayContext);
  if (!ctx) {
    throw new Error("useTray must be used within a TrayProvider");
  }
  return ctx;
}
