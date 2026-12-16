"use client";

import { Toaster as SonnerToaster } from "sonner";
import { useTheme } from "@/components/ThemeProvider";

export function Toaster() {
  const { theme } = useTheme();

  return (
    <SonnerToaster
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          borderRadius: "1rem",
        },
      }}
    />
  );
}
