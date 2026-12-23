import { create } from "zustand";
import type { HoverInfo } from "./context";

/** The one hover / focus card on the stage (screen spec A.7), kept outside React state so pointer moves stay cheap. */
interface HoverState {
  info: HoverInfo | null;
  at: { x: number; y: number } | null;
  show: (info: HoverInfo, at: { x: number; y: number }) => void;
  hide: () => void;
}

export const useHoverStore = create<HoverState>()((set) => ({
  info: null,
  at: null,
  show: (info, at) => set({ info, at }),
  hide: () => set({ info: null, at: null }),
}));
