import { createLessonStore } from "../store";
import type { BoothState, SlotState } from "../spark-floor";
import { BIG_TASKS, C0, E0, type Ask, type Limit } from "./data";

/** Interactive state for lesson 03.01, one slice per step. The Base (the floor) reads only this store. */
export interface DriverFields {
  // The floor: what the Base draws. Scenes drive busy / booth / scaled from the playhead.
  executors: number;
  cores: number;
  busy: SlotState[];
  boothState: BoothState;
  /** Step 5: the four extra workstations are powered on. */
  scaled: boolean;
  // 5 · Predict
  tasks: number;
  slow: boolean;
  // 6 · Break it
  ask: Ask;
  limit: Limit;
  // 7 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

const FLOOR = { executors: E0, cores: C0, busy: [] as SlotState[], boothState: "idle" as BoothState, scaled: true };

/** What a scene may push into the Base as the playhead moves. */
export type DriverPatch = Partial<Pick<DriverFields, "busy" | "boothState" | "scaled">>;

export const { use: useDriver, reset: resetDriverStep } = createLessonStore<DriverFields>({
  1: { ...FLOOR },
  2: { ...FLOOR },
  3: { ...FLOOR },
  4: { ...FLOOR },
  5: { ...FLOOR, executors: 8, scaled: false, tasks: BIG_TASKS, slow: false },
  6: { ...FLOOR, ask: "collect", limit: "1gb" },
  7: { ...FLOOR, placed: [], picked: null, hint: null },
});
