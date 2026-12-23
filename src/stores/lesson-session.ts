import { create } from "zustand";
import { SPEEDS, type Speed } from "@/lib/tokens/motion";

/**
 * Transient per-step playback state (Visual Bible 7.5, 9.2).
 * Every step is a scrubbable 0 → 1 timeline divided into named beats. A step without a
 * simulation has no timeline: the transport stays disabled.
 *
 * When a lesson runs a simulation, its player attaches as the *driver*: the transport and the
 * stepper keep calling the store, and the store forwards to the player, which reflects its
 * playhead back here for display.
 */
export interface StepTimeline {
  /** Named beats, e.g. ["Counter", "Security", …, "Return"]; the scrubber shows one tick per beat. */
  beats: string[];
  /** Where each beat starts, as a fraction of the step (defaults to evenly spaced). */
  beatStarts?: number[];
  /** The speeds this step offers; always includes 1×. */
  speeds: Speed[];
}

export type Playback = "idle" | "playing" | "paused" | "ended";

export interface SessionDriver {
  togglePlay: () => void;
  stepBeat: (delta: 1 | -1) => void;
  seek: (progress: number) => void;
  reset: () => void;
  setSpeed: (speed: Speed) => void;
}

interface LessonSessionState {
  /** `${slug}/${step}` of the step on screen. */
  key: string | null;
  timeline: StepTimeline | null;
  playback: Playback;
  speed: Speed;
  /** 0 → 1 position of the playhead. */
  progress: number;
  /** A Predict step freezes the scene and disables the transport until the learner locks in. */
  predictPending: boolean;
  /** The learner action the step is holding for (e.g. "seal"), if any. */
  waiting: string | null;
  legendOpen: boolean;
  drawerOpen: boolean;
  driver: SessionDriver | null;

  enterStep: (key: string, timeline: StepTimeline | null, predictPending?: boolean) => void;
  attachDriver: (driver: SessionDriver) => void;
  detachDriver: (driver: SessionDriver) => void;
  togglePlay: () => void;
  pause: () => void;
  cycleSpeed: () => void;
  stepBeat: (delta: 1 | -1) => void;
  seek: (progress: number) => void;
  reset: () => void;
  setPredictPending: (pending: boolean) => void;
  setLegendOpen: (open: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
}

export const beatStartsOf = (timeline: StepTimeline) =>
  timeline.beatStarts ?? Array.from({ length: timeline.beats.length }, (_, i) => i / timeline.beats.length);

export const useLessonSessionStore = create<LessonSessionState>()((set, get) => ({
  key: null,
  timeline: null,
  playback: "idle",
  speed: 1,
  progress: 0,
  predictPending: false,
  waiting: null,
  legendOpen: false,
  drawerOpen: false,
  driver: null,

  enterStep: (key, timeline, predictPending = false) =>
    set((s) =>
      s.key === key
        ? s
        : {
            key,
            timeline,
            playback: "idle",
            speed: timeline?.speeds.includes(s.speed) ? s.speed : 1,
            progress: 0,
            predictPending,
            waiting: null,
            drawerOpen: false,
          },
    ),

  attachDriver: (driver) => set({ driver }),
  detachDriver: (driver) => set((s) => (s.driver === driver ? { driver: null } : s)),

  togglePlay: () => {
    const { timeline, predictPending, playback, progress, driver } = get();
    if (!timeline || predictPending) return;
    if (driver) return driver.togglePlay();
    if (playback === "playing") set({ playback: "paused" });
    else set({ playback: "playing", progress: playback === "ended" || progress >= 1 ? 0 : progress });
  },

  pause: () => set((s) => (s.playback === "playing" ? { playback: "paused" } : s)),

  cycleSpeed: () => {
    const { timeline, speed, driver } = get();
    const offered = timeline?.speeds.length ? timeline.speeds : [...SPEEDS];
    const next = offered[(offered.indexOf(speed) + 1) % offered.length];
    if (driver) driver.setSpeed(next);
    else set({ speed: next });
  },

  stepBeat: (delta) => {
    const { timeline, progress, predictPending, driver } = get();
    if (!timeline || predictPending || timeline.beats.length === 0) return;
    if (driver) return driver.stepBeat(delta);
    const starts = beatStartsOf(timeline);
    const current = starts.findLastIndex((p) => p <= progress + 1e-6);
    const target = delta > 0 ? Math.min(starts.length, current + 1) : Math.max(0, progress - starts[current] > 1e-6 ? current : current - 1);
    set({ playback: "paused", progress: target >= starts.length ? 1 : starts[target] });
  },

  seek: (progress) => {
    const driver = get().driver;
    if (driver) return driver.seek(Math.min(1, Math.max(0, progress)));
    set({ progress: Math.min(1, Math.max(0, progress)), playback: "paused" });
  },
  reset: () => {
    const driver = get().driver;
    if (driver) return driver.reset();
    set({ progress: 0, playback: "idle" });
  },
  setPredictPending: (predictPending) => set({ predictPending }),
  setLegendOpen: (legendOpen) => set({ legendOpen }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
}));
