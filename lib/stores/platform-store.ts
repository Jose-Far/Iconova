"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PlatformState {
  recentSearches: string[];
  preferred2DColor: string;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  setPreferred2DColor: (color: string) => void;
}

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set) => ({
      recentSearches: [],
      preferred2DColor: "#121212",
      addRecentSearch: (term) => {
        const clean = term.trim();
        if (clean.length < 2) return;
        set((state) => ({
          recentSearches: [
            clean,
            ...state.recentSearches.filter(
              (item) => item.toLowerCase() !== clean.toLowerCase(),
            ),
          ].slice(0, 6),
        }));
      },
      clearRecentSearches: () => set({ recentSearches: [] }),
      setPreferred2DColor: (color) => set({ preferred2DColor: color }),
    }),
    {
      name: "claydrop-platform-preferences",
    },
  ),
);
