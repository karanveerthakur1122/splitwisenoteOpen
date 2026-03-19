import { useState, useCallback, useEffect } from "react";

export type LayoutMode = "card" | "grid";

const STORAGE_KEY = "keepnotes-layout-mode";

export function useLayoutMode() {
  const [mode, setMode] = useState<LayoutMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === "grid" ? "grid" : "card";
    } catch {
      return "card";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {}
  }, [mode]);

  const toggle = useCallback(() => {
    setMode((prev) => (prev === "card" ? "grid" : "card"));
  }, []);

  return { mode, toggle } as const;
}
