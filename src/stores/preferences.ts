import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cleanLearnerName } from "@/lib/completion/learner";
import { localJSONStorage } from "@/lib/storage";
import { PREFERENCES_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

export type ViewMode = "factory" | "technical";
export type HomeView = "campus" | "list";

export interface PreferencesData {
  /** Light by default; the top-bar toggle switches to dark and is stored locally (Visual Bible 14.7). */
  theme: ThemePreference;
  /** The chosen view carries across steps and lessons (Visual Bible 3.2). */
  view: ViewMode;
  /** Home: campus map (default) or list view (Visual Bible 11.2). */
  homeView: HomeView;
  /** Coach marks show once per learner (Visual Bible 11.4). */
  coachMarksSeen: Record<string, true>;
  /** Predict accuracy is opt-in; the inspection log has no scores by default (Visual Bible 12.3). */
  showPredictAccuracy: boolean;
  /** The Synapse lens (Visual Bible 9.2 row 17): Synapse names on hover cards, the legend, panel chips, and notes, in lessons that offer it. On by default. */
  synapseLens: boolean;
  /** The name printed on the completion record. Self-declared, kept in this browser only, never verified. Empty until the learner enters one. */
  learnerName: string;
}

interface PreferencesState extends PreferencesData {
  setTheme: (theme: ThemePreference) => void;
  setView: (view: ViewMode) => void;
  setHomeView: (homeView: HomeView) => void;
  markCoachMarkSeen: (id: string) => void;
  setShowPredictAccuracy: (on: boolean) => void;
  setSynapseLens: (on: boolean) => void;
  setLearnerName: (name: string) => void;
}

const DEFAULTS: PreferencesData = {
  theme: "light",
  view: "factory",
  homeView: "campus",
  coachMarksSeen: {},
  showPredictAccuracy: false,
  synapseLens: true,
  learnerName: "",
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setTheme: (theme) => set({ theme }),
      setView: (view) => set({ view }),
      setHomeView: (homeView) => set({ homeView }),
      markCoachMarkSeen: (id) =>
        set((s) => (s.coachMarksSeen[id] ? s : { coachMarksSeen: { ...s.coachMarksSeen, [id]: true } })),
      setShowPredictAccuracy: (showPredictAccuracy) => set({ showPredictAccuracy }),
      setSynapseLens: (synapseLens) => set({ synapseLens }),
      setLearnerName: (name) => set({ learnerName: cleanLearnerName(name) }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 2,
      storage: localJSONStorage<PreferencesData>(),
      skipHydration: true,
      migrate: (persisted): PreferencesData => {
        const state = (persisted ?? {}) as Partial<PreferencesData>;
        return { ...DEFAULTS, ...state, theme: state.theme === "dark" ? "dark" : "light" };
      },
      partialize: ({ theme, view, homeView, coachMarksSeen, showPredictAccuracy, synapseLens, learnerName }): PreferencesData => ({
        theme,
        view,
        homeView,
        coachMarksSeen,
        showPredictAccuracy,
        synapseLens,
        learnerName,
      }),
    },
  ),
);
