import { createJSONStorage, type StateStorage } from "zustand/middleware";

const unavailable: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

/**
 * localStorage in the browser (progress is local, like Algo Lab — Visual Bible 12.4);
 * a no-op on the server or where storage is blocked, so the stores always exist.
 */
export function localJSONStorage<S>() {
  return createJSONStorage<S>(() => {
    if (typeof window === "undefined") return unavailable;
    try {
      return window.localStorage;
    } catch {
      return unavailable;
    }
  });
}
