"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import {
  ThemeProvider as NextThemesProvider,
  useTheme as useNextTheme,
} from "next-themes";

export type Theme = "dark" | "light";

function subscribeEmpty() {
  return () => {};
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={true}
      storageKey="iconova-theme"
      disableTransitionOnChange
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </NextThemesProvider>
  );
}

export function useTheme() {
  const { resolvedTheme, setTheme } = useNextTheme();
  const mounted = useSyncExternalStore(
    subscribeEmpty,
    () => true,
    () => false,
  );

  const theme: Theme = resolvedTheme === "light" ? "light" : "dark";
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return {
    theme,
    setTheme,
    toggleTheme,
    mounted,
  };
}
