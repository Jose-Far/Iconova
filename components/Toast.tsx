"use client";

import { useCallback, type ReactNode } from "react";
import { toast } from "sonner";

type ToastTone = "success" | "info";

export function ToastProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useToast() {
  const showToast = useCallback((message: string, tone: ToastTone = "success") => {
    if (tone === "success") {
      toast.success(message);
    } else {
      toast.info(message);
    }
  }, []);

  return { showToast };
}
