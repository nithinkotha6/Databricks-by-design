import { createLessonStore } from "../store";
import { DEFAULT_BATCH, DEFAULT_SIMD, type Expr, type Where } from "./model";

export type Operator = "scan" | "join" | "agg" | "write";
export type PlanKind = "real" | "photon" | "udf";

/** Interactive state for lesson 04.04, one slice per step (Reset restores the step's defaults). */
interface PhotonFields {
  // 1 · Setup: the front line runs Photon (true) or the classic engine (false)
  photon: boolean;
  // 2 · Batches: values per column batch
  batch: number;
  // 3 · Native code: SIMD width and the classic line's garbage-collection pauses
  simd: number;
  gc: boolean;
  // 4 · Operators: the operator in focus
  op: Operator;
  // 5 · Break it: what the Project contains and where it sits
  expr: Expr;
  where: Where;
  // 6 · Inspect: the plan on show and the card or line picked
  plan: PlanKind;
  sel: string | null;
  // 7 · Trade-off: share of the work Photon runs (%), its modelled speed-up, and its DBU rate against classic
  share: number;
  speed: number;
  dbu: number;
  // 8 · Recap
  placed: string[];
  placedAt: Record<string, string>;
  picked: string | null;
  hint: string | null;
}

export const { use: usePhoton, reset: resetPhotonStep } = createLessonStore<PhotonFields>({
  1: { photon: true },
  2: { batch: DEFAULT_BATCH },
  3: { simd: DEFAULT_SIMD, gc: false },
  4: { op: "scan" },
  5: { expr: "udf", where: "early" },
  6: { plan: "real", sel: null },
  7: { share: 80, speed: 3, dbu: 2 },
  8: { placed: [], placedAt: {}, picked: null, hint: null },
});
