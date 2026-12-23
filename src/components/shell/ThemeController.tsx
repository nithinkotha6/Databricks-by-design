"use client";

import { useEffect, useRef } from "react";
import { applyTheme, resolveTheme, systemPrefersDark } from "@/lib/theme";
import { usePreferencesStore } from "@/stores/preferences";
import { useHasHydrated } from "@/stores/hydration";

/**
 * Keeps <html data-theme> in sync with the preference and the system setting (14.7).
 * The boot script already applied the stored theme before paint, so the first sync is silent;
 * later changes crossfade in 160 ms.
 */
export function ThemeController() {
  const hydrated = useHasHydrated();
  const theme = usePreferencesStore((s) => s.theme);
  const settled = useRef(false);

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(resolveTheme(theme, systemPrefersDark()), settled.current);
    settled.current = true;
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme(resolveTheme("system", media.matches), true);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme, hydrated]);

  return null;
}
