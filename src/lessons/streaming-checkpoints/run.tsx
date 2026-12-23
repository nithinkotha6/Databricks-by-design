"use client";

import { Box } from "@/sim/primitives/shapes";
import type { Footprint } from "@/sim/iso";
import {
  BatchTray,
  GateBase,
  LineBase,
  Mover,
  SINK_TABLE_F,
  SinkBase,
  trayPath,
  usePassedEach,
  viewOf,
  type BeltState,
  type GateState,
  type LogRow,
  type TrayState,
} from "../conveyor-hall";
import { BATCH, BATCHES_BEFORE, FIRST_VERSION } from "./model";

/*
 * The conveyor scene shared by the lesson: the gate with its logbook, the line, the silver table with its ledger, and the batch tray that runs
 * the plan → process → sink commit → done sequence of batch 7. `planOf` lays the timeline out for a kill moment (null = no crash); `useRun`
 * turns the playhead into the scene's state; `RunScene` draws it. Everything time-driven lives here (a Scene), the Base only draws the source.
 *
 * First run (ms): offsets/7 written 400 · gate opens 900 · tray reaches the sink 3300 · data file written 3500 · sink commit 4100 · commits/7 4900.
 * Kill "before" = 3800 (file written, sink not committed) · "after" = 4500 (sink committed, no commits/7). The restart waits for the learner at
 * RESTART; then the same batch replays (offsets/7 is read, not written again).
 */

export type Kill = "before" | "after";

export const NEVER = Number.POSITIVE_INFINITY;
export const TRAVEL = 2400;
export const GATE_OPEN_MS = 600;
export const RESTART = 5000;

/** The view that frames the gate, the line and the sink (the Inspect drawer steps use the raised one). */
const BELT_AREA: Footprint = { c0: 9, c1: 39, r0: 2, r1: 14, h: 0 };
export const BELT_VIEW = viewOf(BELT_AREA, 130);
export const BELT_VIEW_RAISED = viewOf(BELT_AREA, 230, 350);
export const WIDE_VIEW = viewOf({ c0: 0, c1: 39, r0: 2, r1: 14, h: 0 }, 130);

export interface Plan {
  kill: Kill | null;
  plan: number;
  open: number;
  write: number;
  seal: number;
  commit: number;
  crash: number;
  restart: number;
  form2: number;
  open2: number;
  write2: number;
  seal2: number;
  skip2: number;
  commit2: number;
  end: number;
}

/** The timeline of batch 7 for a kill moment. `from: "restart"` starts the playhead at the restart (the crash already happened). */
export function planOf(kill: Kill | null, from: "start" | "restart" = "start"): Plan {
  const g = RESTART;
  const shift = from === "restart" ? -g : 0;
  const s = (x: number) => (Number.isFinite(x) ? x + shift : x);
  const k = kill;
  return {
    kill: k,
    plan: s(400),
    open: s(900),
    write: s(3500),
    seal: s(k === "before" ? NEVER : 4100),
    commit: s(k === null ? 4900 : NEVER),
    crash: s(k === "before" ? 3800 : k === "after" ? 4500 : NEVER),
    restart: s(k === null ? NEVER : g),
    form2: s(k === null ? NEVER : g + 600),
    open2: s(k === null ? NEVER : g + 1100),
    write2: s(k === "before" ? g + 3700 : NEVER),
    seal2: s(k === "before" ? g + 4300 : NEVER),
    skip2: s(k === "after" ? g + 3700 : NEVER),
    commit2: s(k === null ? NEVER : g + 5100),
    end: s(k === null ? 5900 : g + 6100),
  };
}

export interface RunView {
  belt: BeltState;
  gate: GateState;
  log: LogRow[];
  rows: number;
  pages: number[];
  /** Data files in the folder that no commit names yet (drawn dashed beside the table). */
  folder: number;
  tray1: TrayState | null;
  tray2: TrayState | null;
  down: boolean;
  f: {
    planned: boolean;
    opened: boolean;
    written: boolean;
    sealed: boolean;
    committed: boolean;
    crashed: boolean;
    restarted: boolean;
    booted: boolean;
    formed2: boolean;
    opened2: boolean;
    written2: boolean;
    sealed2: boolean;
    skipped2: boolean;
    committed2: boolean;
  };
}

const HISTORY: LogRow[] = [4, 5, 6].map((n) => ({ n, planned: true, done: true }));

/** The scene's state at the playhead. */
export function useRun(p: Plan): RunView {
  const [planned, opened, shut1, written, sealed, committed, crashed, restarted, booted, formed2, opened2, shut2, written2, sealed2, skipped2, committed2] = usePassedEach([
    p.plan,
    p.open,
    p.open + GATE_OPEN_MS,
    p.write,
    p.seal,
    p.commit,
    p.crash,
    p.restart,
    p.restart + 300,
    p.form2,
    p.open2,
    p.open2 + GATE_OPEN_MS,
    p.write2,
    p.seal2,
    p.skip2,
    p.commit2,
  ]);
  const down = crashed && !booted;
  const done = committed || committed2;
  const sealedAny = sealed || sealed2;
  const gate: GateState = down ? "failed" : (opened && !shut1 && !restarted) || (opened2 && !shut2) ? "open" : "closed";
  const tray1: TrayState | null = planned && !restarted ? (crashed || !opened ? "planned" : committed ? "committed" : "processing") : null;
  const tray2: TrayState | null = formed2 ? (committed2 ? "committed" : opened2 ? "processing" : "planned") : null;
  return {
    belt: down ? "stopped" : "running",
    gate,
    log: [...HISTORY, { n: BATCH, planned, done, missing: crashed && !done }],
    rows: BATCHES_BEFORE * 2 + (sealedAny ? 2 : 0),
    pages: Array.from({ length: BATCHES_BEFORE }, (_, i) => FIRST_VERSION + i).concat(sealedAny ? [FIRST_VERSION + BATCHES_BEFORE] : []),
    folder: (written && !sealed ? 1 : 0) + (written2 && !sealed2 ? 1 : 0),
    tray1,
    tray2,
    down,
    f: { planned, opened, written, sealed, committed, crashed, restarted, booted, formed2, opened2, written2, sealed2, skipped2, committed2 },
  };
}

/** The dashed crates beside the silver table: data files written to the folder that no commit names (yet). */
function FolderFiles({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const c = SINK_TABLE_F.c0 + 0.8 + i * 1.6;
        return <Box key={i} f={{ c0: c - 0.4, c1: c + 0.4, r0: 2.7, r1: 3.5, h: 0.35 }} mat="silver" dashed />;
      })}
    </>
  );
}

export interface HallProps {
  belt: BeltState;
  gate: GateState;
  log: LogRow[];
  logMode?: "batch" | "files";
  pages: number[];
  rows: number;
  folder?: number;
}

/** Gate + logbook, assembly line, silver table + ledger: the whole path of a batch, driven by state. */
export function Hall({ belt, gate, log, logMode = "files", pages, rows, folder = 0 }: HallProps) {
  return (
    <>
      <GateBase belt={belt} gate={gate} log={log} logMode={logMode} />
      <LineBase belt={belt} />
      <SinkBase belt={belt} pages={pages} rows={rows} />
      <FolderFiles count={folder} />
    </>
  );
}

/** The hall plus batch 7's tray(s) for a run. */
export function RunScene({ p, v, logMode = "files" }: { p: Plan; v: RunView; logMode?: "batch" | "files" }) {
  return (
    <>
      <Hall belt={v.belt} gate={v.gate} log={v.log} logMode={logMode} pages={v.pages} rows={v.rows} folder={v.folder} />
      {v.tray1 && (
        <Mover path={trayPath("form", "sink")} t0={p.open} t1={p.open + TRAVEL} ease={false} showBefore>
          <BatchTray n={BATCH} state={v.tray1} rows={4} />
        </Mover>
      )}
      {v.tray2 && (
        <Mover path={trayPath("form", "sink")} t0={p.open2} t1={p.open2 + TRAVEL} ease={false} showBefore>
          <BatchTray n={BATCH} state={v.tray2} rows={4} />
        </Mover>
      )}
    </>
  );
}
