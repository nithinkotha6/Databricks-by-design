"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isTypingTarget, modalOpen } from "@/lib/keyboard";
import { routes } from "@/lib/routes";
import { usePreferencesStore } from "@/stores/preferences";
import { useUiStore } from "@/stores/ui";

/**
 * App-wide shortcuts (Visual Bible 11.6): ⌘K / Ctrl+K search, ? shortcuts, G then M campus map.
 * Lesson shortcuts (←/→, 1–9, Space, R, T, P, I, B) live in the lesson shell.
 */
export function GlobalHotkeys() {
  const router = useRouter();

  useEffect(() => {
    let awaitingM = 0;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useUiStore.getState().setSearchOpen(true);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || modalOpen()) return;
      if (e.key === "?") {
        e.preventDefault();
        useUiStore.getState().setShortcutsOpen(true);
        return;
      }
      if (e.key === "g" || e.key === "G") {
        awaitingM = Date.now();
        return;
      }
      if ((e.key === "m" || e.key === "M") && Date.now() - awaitingM < 1200) {
        awaitingM = 0;
        usePreferencesStore.getState().setHomeView("campus");
        router.push(routes.home());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return null;
}
