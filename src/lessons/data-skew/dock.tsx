"use client";

import { useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import {
  HIST_AT,
  Mover,
  Pallet,
  SaltSplitter,
  ShopBase,
  SkewDock,
  SPLITTER_AT,
  StageBar,
  TASK_MODEL,
  TaskHistogram,
  fmtBytes,
  smallToExec,
  towerToPiece,
  towerToSide,
  usePassedEach,
} from "../tuning-shop";
import { doneAtTime, durationsOf, fmtMs, hotBytes, KIND_LABEL, type DockRun } from "./model";
import { TL } from "./world";

/*
 * The dock of lesson 11.04 as one scene part: the tuning shop's SkewDock (200 pallets and the tower) with a stage bar that follows the run's timeline, the
 * salt splitter, the tokens that fly when a fix applies, and the task-duration histogram. The Base is the dock and the control room, drawn once.
 */

export function Base() {
  return <ShopBase zones={["dock", "screen"]} />;
}

/** Tasks done (all, and not counting the hot task or its slices) as the playhead passes the run's marks. */
export function useProgress(run: DockRun): { done: number; others: number } {
  const passed = usePassedEach(run.markTimes);
  const k = passed.filter(Boolean).length;
  return { done: k > 0 ? run.doneAt[k - 1] : 0, others: k > 0 ? run.othersAt[k - 1] : 0 };
}

/** `199/200`, as a text value that follows the playhead without re-rendering. */
export function useStageText(run: DockRun) {
  const t = useT();
  return useTransform(t, (v): string => `${doneAtTime(run, v)}/${run.total}`);
}

function FixTokens({ run }: { run: DockRun }) {
  if (!run.applied || run.droppedByJoin) return null;
  const t0 = TL.fix - 700;
  switch (run.opts.fix) {
    case "aqe":
    case "salt":
      return (
        <>
          {Array.from({ length: run.pieces }, (_, k) => (
            <Mover key={k} path={towerToPiece(k, run.pieces)} t0={t0 + k * 30} t1={TL.fix} showAfter={false}>
              <Pallet c={0} r={0} size="small" scale={0.45} state="running" hover={false} />
            </Mover>
          ))}
        </>
      );
    case "splitNull":
      return (
        <Mover path={towerToSide()} t0={TL.fix - 900} t1={TL.fix}>
          <Pallet c={0} r={0} size="medium" scale={0.7} label={KIND_LABEL[run.opts.kind].tag} hover={{ factory: "DIVERTED ROWS", real: "Rows split off before the shuffle", description: "They take their own cheap path and rejoin the result afterwards" }} />
        </Mover>
      );
    case "broadcast":
      return (
        <>
          {Array.from({ length: 4 }, (_, i) => (
            <Mover key={i} path={smallToExec(i)} t0={t0 + i * 60} t1={TL.fix}>
              <Pallet c={0} r={0} size="small" scale={0.5} hover={{ factory: "COPY OF THE SMALL SIDE", real: "Broadcast variable", description: "Every executor holds a full copy, so the big side stays where it is" }} />
            </Mover>
          ))}
        </>
      );
    default:
      return null;
  }
}

/** The factory-log rows every fix step shares: the shuffle is written, the fix line, the tasks start, and how the stage ends (modelled). */
export function fixRows(run: DockRun, fixLine: string): Array<{ at: number | undefined; line: string }> {
  return [
    { at: 1, line: `● The shuffle is written: the hot partition holds ${fmtBytes(hotBytes(run))}` },
    { at: TL.fix, line: fixLine },
    { at: TL.run, line: `● ${run.total} tasks start on ${TASK_MODEL.slots} slots` },
    run.endAt !== null ? { at: run.endAt, line: `✓ The stage is done after ${fmtMs(run.stats.stageMs)} (modelled)` } : { at: TL.hist, line: "▲ The stage still waits for one big task" },
  ];
}

export interface DockWorldProps {
  run: DockRun;
  /** Draw the task-duration histogram once the other tasks are done. */
  hist?: boolean;
  /** Draw the salt splitter (salting steps). */
  splitter?: boolean;
}

export function DockWorld({ run, hist = false, splitter = false }: DockWorldProps) {
  const [flipped, spilling, histNow] = usePassedEach([run.flipAt ?? Infinity, TL.spill, TL.hist]);
  const { done, others } = useProgress(run);
  const hotState = run.towerBefore ? (flipped ? run.hotState : "tower") : run.hotState;
  const d = durationsOf(run);
  return (
    <>
      <SkewDock sizes={run.sizes} hot={run.hot} finished={others} hotState={hotState} pieces={run.pieces} spilled={run.towerSpills && spilling} bar={false} />
      <StageBar done={done} total={run.total} running={Math.min(TASK_MODEL.slots, Math.max(0, run.total - done))} label="Stage 3" />
      {splitter && <SaltSplitter c={SPLITTER_AT[0]} r={SPLITTER_AT[1]} state={run.applied && flipped ? "splitting" : "off"} n={run.pieceCount || run.opts.n} keyLabel={KIND_LABEL[run.opts.kind].key} />}
      <FixTokens run={run} />
      {hist && histNow && (
        <TaskHistogram c={HIST_AT[0]} r={HIST_AT[1]} h={HIST_AT[2]} bins={run.bins} title="Task duration (modelled)" fmt={fmtMs} stats={{ median: fmtMs(d.median), max: fmtMs(d.max), ratio: `${d.ratio.toFixed(1)}×` }} />
      )}
    </>
  );
}
