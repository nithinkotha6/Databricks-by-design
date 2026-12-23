"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** "⌘K" on Apple platforms, "Ctrl K" elsewhere; the server renders "⌘K" (screen spec A.3). */
export function useSearchShortcutLabel(): string {
  return useSyncExternalStore(
    subscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );
}
