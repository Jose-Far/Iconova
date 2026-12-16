import type { ReactNode } from "react";

interface CatalogFilterBarProps {
  topControls: ReactNode;
  chips: ReactNode;
  subRow?: ReactNode;
}

/**
 * Shared sticky filter toolbar for both /icons (3D) and /icons-2d (2D).
 * Sits cleanly below the h-16 navbar with an opaque/blurred backdrop and
 * pairs with CatalogResultsContainer scroll-margin/padding to prevent grid overlap.
 */
export function CatalogFilterBar({
  topControls,
  chips,
  subRow,
}: CatalogFilterBarProps) {
  return (
    <div className="sticky top-16 z-30 -mx-4 border-y border-[var(--color-border)] bg-[var(--color-bg-elevated)]/95 px-4 py-4 shadow-sm backdrop-blur-xl sm:mx-0 sm:rounded-3xl sm:border sm:px-5">
      <div className="space-y-3.5">
        {topControls}
        {chips}
        {subRow}
      </div>
    </div>
  );
}

export function CatalogResultsContainer({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 scroll-mt-56 pt-3">
      {children}
    </div>
  );
}
