"use client";

import { useEffect, useRef } from "react";
import { applyTheme, resolveTheme } from "@/lib/theme";
import { usePreferencesStore } from "@/stores/preferences";
import { useHasHydrated } from "@/stores/hydration";

/**
 * Keeps <html data-theme> in sync with the stored preference (14.7).
 * The boot script already applied the stored theme before paint, so the first sync is silent;
 * later changes crossfade in 160 ms.
 */
export function ThemeController() {
  const hydrated = useHasHydrated();
  const theme = usePreferencesStore((s) => s.theme);
  const settled = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(resolveTheme(theme), settled.current);
    settled.current = true;
  }, [theme, hydrated]);

  return null;
}
