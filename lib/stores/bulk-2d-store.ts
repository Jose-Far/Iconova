"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Selected2DIcon {
  slug: string;
  name: string;
  set: string;
  svgPath: string;
  license: string;
}

interface Bulk2DState {
  selected: Selected2DIcon[];
  toggleIcon: (icon: Selected2DIcon) => void;
  selectMany: (icons: Selected2DIcon[]) => void;
  removeIcon: (slug: string) => void;
  clearAll: () => void;
}

export const useBulk2DStore = create<Bulk2DState>()(
  persist(
    (set) => ({
      selected: [],
      toggleIcon: (icon) =>
        set((state) => {
          const exists = state.selected.some((item) => item.slug === icon.slug);
          return {
            selected: exists
              ? state.selected.filter((item) => item.slug !== icon.slug)
              : [...state.selected, icon],
          };
        }),
      selectMany: (icons) =>
        set((state) => {
          const map = new Map(state.selected.map((i) => [i.slug, i]));
          for (const icon of icons) {
            map.set(icon.slug, icon);
          }
          return { selected: Array.from(map.values()) };
        }),
      removeIcon: (slug) =>
        set((state) => ({
          selected: state.selected.filter((item) => item.slug !== slug),
        })),
      clearAll: () => set({ selected: [] }),
    }),
    {
      name: "claydrop-bulk-2d-tray",
    },
  ),
);
