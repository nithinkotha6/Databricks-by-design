import { createLessonStore } from "../store";

/** Interactive state for lesson 06.03, one slice per step (Reset restores the step's defaults). */
interface WatermarkFields {
  // 1 · Event time: how the tally groups the orders
  clock: "event" | "arrival";
  // 2 · State store: keep the board between batches, or wipe it
  keep: boolean;
  // 3 · Windows: tumbling or sliding, and the order time the learner tries (minutes after 10:00)
  win: "tumbling" | "sliding";
  minute: number;
  // 4 · No watermark: the output mode
  mode: "update" | "append";
  // 5 · Watermark: index into DELAY_STOPS
  delay5: number;
  // 6 · Predict: what-if delay (index into DELAY_STOPS)
  delay6: number;
  // 7 · Join: the batch shown (0 to 10)
  jb: number;
  // 8 · Trade-off: index into DELAY_STOPS, and the state store provider
  delay8: number;
  rocks: boolean;
  // 9 · Recap
  placed: string[];
  picked: string | null;
  hint: string | null;
}

export const { use: useWm, reset: resetWmStep } = createLessonStore<WatermarkFields>({
  1: { clock: "event" },
  2: { keep: true },
  3: { win: "tumbling", minute: 19 },
  4: { mode: "update" },
  5: { delay5: 2 },
  6: { delay6: 2 },
  7: { jb: 10 },
  8: { delay8: 2, rocks: false },
  9: { placed: [], picked: null, hint: null },
});
