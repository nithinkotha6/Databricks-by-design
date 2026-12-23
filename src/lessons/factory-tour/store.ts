import { create } from "zustand";

/**
 * Factory Tour — the learner's hands-on state, per step. The timeline (the player) owns what
 * the factory does on its own; this store owns what the learner set: switches, sliders, drags,
 * what-ifs, and explorations. Each step's slice resets when the step is entered or reset.
 */
export type Lane = "orders" | "shipments";
export type Door = "bronze" | "silver" | "gold";
export type Group = "finance" | "engineering";

export interface Attempt {
  id: number;
  door: Door;
  group: Group;
  allowed: boolean;
}

export interface TourState {
  // Step 1 · Arrival
  dragging: boolean;
  // Step 2 · Storage
  showYesterday: boolean;
  delivered: Array<{ lane: Lane; mb: number }>;
  lens: Lane | null;
  // Step 3 · Compute
  crew: "classic" | "serverless";
  workers: number;
  stopped: boolean;
  // Step 4 · Delta
  ledgerOn: boolean;
  /** Explorations after the timeline: write and seal again. */
  reads: Array<{ id: number; label: string; torn: boolean }>;
  // Step 5 · Transform
  heldRows: boolean;
  /** Bad deliveries the learner dropped on Belt 1, with the playhead time of the drop. */
  bad: Array<{ kind: "malformed" | "duplicate"; at: number }>;
  // Step 6 · Govern
  door: Door | null;
  group: Group;
  granted: boolean;
  lineage: boolean;
  columnLineage: boolean;
  attempts: Attempt[];
  // Step 7 · Serve
  users: number | null;
  autoStop: boolean;
  plugged: boolean;
  // Step 8 · Query
  packing: "clustered" | "random";
  runs: number;
  tab: "profile" | "plan" | "files";
  // Step 9 · Insights
  whole: boolean;
  placed: string[];
  picked: string | null;
  hint: string | null;
  /** The building a correct recap drop is lighting (600 ms). */
  flash: string | null;
  routeRun: number;
  answerRun: number;

  set: (patch: Partial<TourState>) => void;
}

const STEP_DEFAULTS: Record<number, Partial<TourState>> = {
  1: { dragging: false },
  2: { showYesterday: false, delivered: [], lens: null },
  3: { crew: "classic", workers: 4, stopped: false },
  4: { ledgerOn: true, reads: [] },
  5: { heldRows: false, bad: [] },
  6: { door: null, group: "finance", granted: false, lineage: true, columnLineage: false, attempts: [] },
  7: { users: null, autoStop: true, plugged: false },
  8: { packing: "clustered", runs: 0, tab: "profile" },
  9: { whole: false, placed: [], picked: null, hint: null, flash: null, routeRun: 0, answerRun: 0 },
};

export const useTour = create<TourState>()((set) => ({
  ...(Object.assign({}, ...Object.values(STEP_DEFAULTS)) as Omit<TourState, "set">),
  set: (patch) => set(patch),
}));

export const resetTourStep = (n: number) => useTour.setState(STEP_DEFAULTS[n] ?? {});
