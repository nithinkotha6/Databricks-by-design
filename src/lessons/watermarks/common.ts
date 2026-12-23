import { clock, viewOf, type TallyCol, type WindowDef } from "../conveyor-hall";
import { BOARD_F, type BandSpec } from "./board";

/** The station of every board step: the event-time area (a closer view than the kit's `board` station, for the 0.55 tile per minute rail). */
export const ST = viewOf(BOARD_F, 130);

/** Tally columns from per-window totals, oldest window first. */
export const winCols = (totals: ReadonlyMap<number, number>): TallyCol[] =>
  [...totals.entries()]
    .sort(([a], [b]) => a - b)
    .map(([start, count]) => ({ label: clock(start), count }));

/** Window bands for the given starts; sliding windows alternate between two rows so they can overlap. */
export const bandsOf = (starts: readonly number[], def: WindowDef, state: "open" | "emitted" = "open", counts?: ReadonlyMap<number, number>): BandSpec[] =>
  [...starts]
    .sort((a, b) => a - b)
    .map((s) => ({
      w: { startMin: s, endMin: s + def.sizeMin },
      row: def.slideMin < def.sizeMin ? (((s / def.slideMin) % 2) + 2) % 2 : 0,
      state,
      count: state === "emitted" ? counts?.get(s) : undefined,
    }));

/** When each event lands: `start` plus `gap` per event already landed in its file. */
export const landTimes = <E extends { file: number }>(events: readonly E[], starts: Record<number, number>, gap: number): number[] => {
  const seen: Record<number, number> = {};
  return events.map((e) => {
    const k = (seen[e.file] = (seen[e.file] ?? -1) + 1);
    return starts[e.file] + k * gap;
  });
};
