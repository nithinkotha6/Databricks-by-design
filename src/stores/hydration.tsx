"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useCompletionUi } from "./completion";
import { usePreferencesStore } from "./preferences";
import { useProgressStore } from "./progress";

/**
 * Persisted stores skip automatic hydration so the server render and the first client render
 * match. StoreHydrator rehydrates them once after mount; useHasHydrated gates UI that would
 * otherwise flash default values (for example the Continue card).
 */
export function StoreHydrator() {
  useEffect(() => {
    void usePreferencesStore.persist.rehydrate();
    void useProgressStore.persist.rehydrate();
    void useCompletionUi.persist.rehydrate();
  }, []);
  return null;
}

const subscribe = (onChange: () => void) => {
  const a = usePreferencesStore.persist.onFinishHydration(onChange);
  const b = useProgressStore.persist.onFinishHydration(onChange);
  const c = useCompletionUi.persist.onFinishHydration(onChange);
  return () => {
    a();
    b();
    c();
  };
};
const getSnapshot = () => usePreferencesStore.persist.hasHydrated() && useProgressStore.persist.hasHydrated() && useCompletionUi.persist.hasHydrated();
const getServerSnapshot = () => false;

export function useHasHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
