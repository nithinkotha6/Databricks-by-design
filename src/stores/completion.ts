import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localJSONStorage } from "@/lib/storage";

export type Paper = "letter" | "a4";

interface CompletionUiState {
  /** The completion the learner already dismissed the offer card for (its completedAt), so it never nags. */
  offerDismissedFor: string | null;
  paper: Paper;
  includeRouteDetail: boolean;
  /** The full-screen film is playing. Not persisted. */
  filmOpen: boolean;

  dismissOffer: (completedAt: string) => void;
  setPaper: (paper: Paper) => void;
  setIncludeRouteDetail: (include: boolean) => void;
  openFilm: () => void;
  closeFilm: () => void;
}

type Persisted = Pick<CompletionUiState, "offerDismissedFor" | "paper" | "includeRouteDetail">;

export const COMPLETION_STORAGE_KEY = "lf-completion";

export const useCompletionUi = create<CompletionUiState>()(
  persist(
    (set) => ({
      offerDismissedFor: null,
      paper: "letter",
      includeRouteDetail: false,
      filmOpen: false,

      dismissOffer: (offerDismissedFor) => set({ offerDismissedFor }),
      setPaper: (paper) => set({ paper }),
      setIncludeRouteDetail: (includeRouteDetail) => set({ includeRouteDetail }),
      openFilm: () => set({ filmOpen: true }),
      closeFilm: () => set({ filmOpen: false }),
    }),
    {
      name: COMPLETION_STORAGE_KEY,
      version: 1,
      storage: localJSONStorage<Persisted>(),
      skipHydration: true,
      partialize: ({ offerDismissedFor, paper, includeRouteDetail }): Persisted => ({ offerDismissedFor, paper, includeRouteDetail }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Persisted>;
        return {
          ...current,
          offerDismissedFor: typeof p.offerDismissedFor === "string" ? p.offerDismissedFor : null,
          paper: p.paper === "a4" ? "a4" : "letter",
          includeRouteDetail: p.includeRouteDetail === true,
        };
      },
    },
  ),
);
