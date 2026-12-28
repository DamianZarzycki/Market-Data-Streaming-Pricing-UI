import { useState } from "react";
import {
  DRAWER_DEFAULT_WIDTH,
  DRAWER_MAX_WIDTH,
  DRAWER_MIN_WIDTH,
} from "@/components/layout/WorkspaceLayout";

function readWidth(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const value = raw == null ? DRAWER_DEFAULT_WIDTH : Number(raw);
    if (!Number.isFinite(value)) return DRAWER_DEFAULT_WIDTH;
    return Math.min(DRAWER_MAX_WIDTH, Math.max(DRAWER_MIN_WIDTH, value));
  } catch {
    return DRAWER_DEFAULT_WIDTH;
  }
}

/** The width of a view's right panel, remembered in localStorage under `key`. */
export function useDrawerWidth(key: string): [number, (width: number) => void] {
  const [width, setWidth] = useState(() => readWidth(key));

  const change = (next: number) => {
    setWidth(next);
    try {
      window.localStorage.setItem(key, String(next));
    } catch {
      // The panel still resizes for this session when storage is blocked.
    }
  };

  return [width, change];
}
