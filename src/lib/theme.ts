export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const PREFERENCES_STORAGE_KEY = "lf-preferences";
export const PROGRESS_STORAGE_KEY = "lf-progress";

/**
 * Inline <head> script: applies the persisted theme before first paint so there is no flash.
 * Follows the system setting unless the learner chose light or dark (Visual Bible 14.7).
 */
export const THEME_BOOT_SCRIPT = `(function(){var d=document.documentElement,t="system";try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFERENCES_STORAGE_KEY,
)})||"null");if(s&&s.state&&s.state.theme)t=s.state.theme}catch(e){}var k=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);d.dataset.theme=k?"dark":"light"})();`;

export function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

/** Swaps the theme with a 160 ms crossfade (instant under reduced motion). */
export function applyTheme(theme: ResolvedTheme, animate: boolean): void {
  const root = document.documentElement;
  if (root.dataset.theme === theme) return;
  const swap = () => {
    root.dataset.theme = theme;
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && !reduced && document.visibilityState === "visible" && typeof document.startViewTransition === "function") {
    const transition = document.startViewTransition(swap);
    // A skipped transition (another one started, or the page hid) still applies the swap; only its promises reject.
    transition.ready.catch(() => {});
    transition.finished.catch(() => {});
  } else {
    swap();
  }
}
