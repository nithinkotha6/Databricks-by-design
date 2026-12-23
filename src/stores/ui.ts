import { create } from "zustand";
import type { ViewMode } from "./preferences";

/**
 * Sidebar (Visual Bible 4.4, 11.4): 280 px. In "auto" it is collapsed on lesson screens below
 * xl, docked on other pages at lg and up, and pinned at xl. Below lg it opens as an overlay.
 */
export type SidebarMode = "auto" | "open" | "closed";

interface UiState {
  sidebar: SidebarMode;
  overlaySidebarOpen: boolean;
  searchOpen: boolean;
  shortcutsOpen: boolean;
  settingsOpen: boolean;
  /** The X-ray sweep in flight (Visual Bible 7.8); `id` restarts the animation. */
  sweep: { id: number; to: ViewMode } | null;
  /** Polite screen-reader announcement (Visual Bible 9.2 row 14, 11.7). */
  announcement: { id: number; text: string } | null;

  setSidebar: (mode: SidebarMode) => void;
  setOverlaySidebarOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  startSweep: (to: ViewMode) => void;
  endSweep: () => void;
  announce: (text: string) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  sidebar: "auto",
  overlaySidebarOpen: false,
  searchOpen: false,
  shortcutsOpen: false,
  settingsOpen: false,
  sweep: null,
  announcement: null,

  setSidebar: (sidebar) => set({ sidebar }),
  setOverlaySidebarOpen: (overlaySidebarOpen) => set({ overlaySidebarOpen }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  startSweep: (to) => set((s) => ({ sweep: { id: (s.sweep?.id ?? 0) + 1, to } })),
  endSweep: () => set({ sweep: null }),
  announce: (text) => set((s) => ({ announcement: { id: (s.announcement?.id ?? 0) + 1, text } })),
}));
