import type { ComponentType } from "react";
import type { Camera } from "@/sim/camera";
import type { Station } from "@/sim/iso";
import type { Player, StepScript } from "@/sim/player";
import type { LegendItem } from "@/components/lesson/SceneOverlays";

/**
 * A lesson module plugs a simulation into the lesson frame. The frame owns layout, navigation,
 * views, and progress; the module owns the world, each step's scene, overlays, and panel copy.
 */
export interface StepDef {
  /** The camera station the step rests at (Visual Bible 5.7). */
  station: Station;
  /** The step's deterministic timeline: beats, learner gates, duration, speeds. */
  script: StepScript;
  /** On a revisit (not the lesson's first step shown), start here instead of 0 (e.g. skip a load beat). */
  revisitFrom?: number;
  /** A Predict gate: playback holds there, frozen, until the learner locks in an answer. */
  predictGate?: string;
  /** Zone sign text (top left). */
  zone: string;
  /** Replaces the static zone sign and legend when they change within the step (e.g. 9a → 9b). */
  Zone?: ComponentType;
  LegendView?: ComponentType;
  /** World and screen layers, rendered inside the Stage. */
  Scene: ComponentType;
  /** Scene overlays: sim clock, facts mini, control panel, drawers. */
  Overlays: ComponentType;
  /** Teaching-panel content below the step title (body, action card, note, facts, log). */
  Panel: ComponentType;
  legend: { focal: LegendItem[]; context: LegendItem[] };
  /** Technical View chips: the real names in this step. */
  realNames: string[];
  /** Renames the panel's Next button (e.g. "Rewind to Tuesday"). */
  nextLabel?: string;
  /**
   * Plays on the way out (forward only), e.g. a rewind. Resolves when navigation may proceed.
   * Reduced motion: resolve at once and let the next step show the end state.
   */
  leave?: (ctx: LeaveContext) => Promise<void>;
}

export interface LeaveContext {
  reduced: boolean;
  setLeaving: (leaving: boolean) => void;
  release: (gate: string) => void;
  isReleased: (gate: string) => boolean;
  wait: (ms: number) => Promise<void>;
  /** The step's player and the camera, for leaves that finish the step's task on the way out. */
  player: Player;
  camera: Camera;
}

export interface LessonModule {
  slug: string;
  /** Accessible name of the scene. */
  label: string;
  steps: StepDef[];
  /** Persistent world drawn under every step, in world space (it never remounts, so it never blinks). */
  Base?: ComponentType<{ n: number }>;
  stepper: { glyphs: string[]; simTimes: string[]; rewindBefore: number[] };
  /** Reset a step's interactive state (on entry and on Reset). */
  resetStep: (n: number) => void;
}
