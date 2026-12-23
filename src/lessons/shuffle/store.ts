import { createLessonStore } from "../store";

/** Interactive state for lesson 03.04, one slice per step (Reset restores the step's defaults). */
interface ShuffleFields {
  // 1 · Setup, 2 · Map side: the featured customer whose chips are ringed (0 to 2)
  customer: number;
  // 3 · The exchange: which reducer's arcs are lit ("all" or "0" to "2")
  lane: string;
  // 4 · Reduce side: the task's memory share is short, so big partitions spill
  short: boolean;
  // 5 · Inspect: the selected plan or UI line
  line: string | null;
  // 6 · Break it: index into INPUT_STOPS
  inputIdx: number;
  // 7 · Fix it: index into PARTITION_STOPS, and AQE coalescing on or off
  partIdx: number;
  aqe: boolean;
  // 8 · Avoid it
  filter: boolean;
  pre: boolean;
  broadcast: boolean;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useShuffle, reset: resetShuffleStep } = createLessonStore<ShuffleFields>({
  1: { customer: 0 },
  2: { customer: 0 },
  3: { lane: "all" },
  4: { short: false },
  5: { line: null },
  6: { inputIdx: 3 },
  7: { partIdx: 0, aqe: true },
  8: { filter: false, pre: false, broadcast: false },
  9: { placed: [], picked: null, hint: null },
});
