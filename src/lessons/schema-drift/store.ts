import { createLessonStore } from "../store";
import type { EvolutionModeId, SourceChange } from "../receiving-docks";
import type { Fmt, Incoming, SinkOption, Setting, Waiting } from "./model";

/** Interactive state for lesson 07.03, one slice per step (Reset restores the step's defaults). */
export interface DriftFields {
  // 1 · Setup: what the source changes
  change: SourceChange;
  // 2 · Inference: files waiting in the folder
  waiting: Waiting;
  // 3 · Types: file format and the setting
  fmt: Fmt;
  setting: Setting;
  // 4 · Break it: a Lakeflow Job restarts the stream
  retry: boolean;
  // 5 · Fix it: the evolution mode
  mode: EvolutionModeId;
  // 6 · Inspect: the schema file shown on the board
  ver: 0 | 1;
  // 7 · Rescued data
  price: "ok" | "text";
  rescuedOn: boolean;
  // 8 · The sink
  incoming: Incoming;
  option: SinkOption;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useDrift, reset: resetDriftStep } = createLessonStore<DriftFields>({
  1: { change: "newColumn" },
  2: { waiting: "3" },
  3: { fmt: "json", setting: "default" },
  4: { retry: false },
  5: { mode: "addNewColumns" },
  6: { ver: 1 },
  7: { price: "text", rescuedOn: true },
  8: { incoming: "newColumn", option: "off" },
  9: { placed: [], picked: null, hint: null },
});
