"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, BELT_H, BELT_R, GateBase, LineBase, LOGBOOK_AT, Mover, SINK_TABLE_F, SinkBase, TRAY_AT, trayPath, usePassedEach, type LogRow } from "../conveyor-hall";
import { BATCH, BATCHES_BEFORE, FIRST_VERSION, FROM_DOCS, ROWS_AFTER as ROWS_BEFORE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { GATE_OPEN_MS, TRAVEL, WIDE_VIEW } from "./run";
import { useCk, type Fate } from "./store";

/* Step 8 · Break it — delete or share a checkpoint. FROM THE DOCS, NOT RUN HERE: the captured runs did not cover it. One crate in the table = one batch of 24 rows (illustrative). */

const ST = WIDE_VIEW;
const T = { stop: 800, act: 1600, boot: 2400, form: 2600, open: 3100, seal: 5900, done: 6500, end: 7400 } as const;
const OPTIONS: Array<{ value: Fate; label: string }> = [
  { value: "keep", label: "Keep it" },
  { value: "delete", label: "Delete it" },
  { value: "share", label: "Share it" },
];
const HISTORY: LogRow[] = [4, 5, 6, 7].map((n) => ({ n, planned: true, done: true }));
const book: [number, number, number] = [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6];
const OLD_PAGES = Array.from({ length: BATCHES_BEFORE + 1 }, (_, i) => FIRST_VERSION + i);
/** The new batch's number: 8 resumes the old numbering, 0 is a fresh start. */
const nextBatch = (fate: Fate) => (fate === "delete" ? 0 : BATCH + 1);

function useFate(fate: Fate) {
  const [stopped, acted, booted, formed, rawOpened, rawShut, rawSealed, finished] = usePassedEach([T.stop, T.act, T.boot, T.form, T.open, T.open + GATE_OPEN_MS, T.seal, T.done]);
  // Sharing shows no outcome (the docs say only "never"): the queries wait and nothing runs.
  const live = fate !== "share";
  const [opened, shut, sealed, done] = [live && rawOpened, live && rawShut, live && rawSealed, live && finished];
  const wiped = fate === "delete" && acted;
  const n = nextBatch(fate);
  const next: LogRow[] = formed && live ? [{ n, planned: true, done }] : [];
  const log: LogRow[] = wiped ? next : [...HISTORY, ...next];
  const crates = BATCHES_BEFORE + 1 + (sealed ? (fate === "delete" ? BATCHES_BEFORE + 1 : 1) : 0);
  return { stopped, acted, booted, formed, opened, shut, sealed, done, finished, wiped, n, log, crates, down: stopped && !booted };
}

function Scene() {
  const fate = useCk((s) => s.fate);
  const v = useFate(fate);
  const items: PlateItem[] = [
    { id: "docs", at: [4, 8, 0.6], dx: -40, dy: -72, ring: "var(--skipped-text)", factory: ["FROM THE DOCS,", "NOT RUN HERE"], technical: ["from the docs", "not run here"] },
    ...(v.down && !v.acted ? [{ id: "stop", at: [12.5, 8, 1.3] as const, dx: -150, dy: -48, factory: ["STREAM STOPPED"], technical: ["query stopped", "deploy or restart"] } satisfies PlateItem] : []),
    ...(v.wiped && !v.booted ? [{ id: "wipe", at: book, dx: 46, dy: -16, ring: "var(--danger-text)", factory: ["CHECKPOINT DELETED:", "THE LOGBOOK IS EMPTY"], technical: ["checkpoint deleted", "no offsets, no commits"] } satisfies PlateItem] : []),
    ...(fate === "keep" && v.booted && !v.done ? [{ id: "keep", at: book, dx: 46, dy: -16, ring: "var(--success-text)", factory: [`LOGBOOK KEPT:`, `RESUMES AT B${v.n}`], technical: ["checkpoint kept", `resumes at batch ${v.n}`] } satisfies PlateItem] : []),
    ...(fate === "delete" && v.formed && !v.sealed ? [{ id: "fresh", at: [TRAY_AT.form, BELT_R, 0.8] as const, dx: -70, dy: 74, ring: "var(--warning-text)", factory: ["B0: THE WHOLE", "SNAPSHOT, AGAIN"], technical: ["fresh query: batch 0", "complete snapshot of the source"] } satisfies PlateItem] : []),
    ...(fate === "delete" && v.sealed ? [{ id: "dupes", at: [SINK_TABLE_F.c0 + 2, SINK_TABLE_F.r1 + 0.4, 0.5] as const, dx: -40, dy: 52, ring: "var(--danger-text)", factory: ["WRITTEN AGAIN:", "DUPLICATES"], technical: ["new query id: no stamp to skip", "rows written again (illustrative)"] } satisfies PlateItem] : []),
    ...(fate === "keep" && v.sealed ? [{ id: "ok", at: [SINK_TABLE_F.c0 + 2, SINK_TABLE_F.r1 + 0.4, 0.5] as const, dx: -40, dy: 52, ring: "var(--success-text)", factory: ["ONLY THE NEW BATCH"], technical: ["batch 8 committed", "no rows twice"] } satisfies PlateItem] : []),
    ...(fate === "share" && v.formed ? [{ id: "share", at: [TRAY_AT.form, BELT_R + 1.7, 0.8] as const, dx: -80, dy: 70, ring: "var(--danger-text)", factory: ["TWO QUERIES, ONE LOGBOOK:", "THE DOCS SAY NEVER"], technical: ["two queries, one checkpoint", "the docs: never share"] } satisfies PlateItem] : []),
    ...(fate === "share" && v.finished ? [{ id: "none", at: book, dx: 46, dy: -16, ring: "var(--skipped-text)", factory: ["NO RESULT SHOWN:", "NOT RUN HERE"], technical: ["outcome not shown", "the docs only say never"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <GateBase belt={v.down ? "stopped" : "running"} gate={v.opened && !v.shut ? "open" : "closed"} log={v.log} logMode="files" />
        <LineBase belt={v.down ? "stopped" : "running"} />
        <SinkBase belt={v.down ? "stopped" : "running"} pages={v.sealed ? OLD_PAGES.concat(FIRST_VERSION + BATCHES_BEFORE + 1) : OLD_PAGES} rows={v.crates} />
        {v.formed && fate !== "share" && (
          <Mover path={trayPath("form", "sink")} t0={T.open} t1={T.open + TRAVEL} ease={false} showBefore>
            <BatchTray n={v.n} state={v.done ? "committed" : v.opened ? "processing" : "planned"} rows={fate === "delete" ? 6 : 4} />
          </Mover>
        )}
        {fate === "share" && v.formed && (
          <>
            <BatchTray c={TRAY_AT.form} r={BELT_R} h={BELT_H} n={BATCH + 1} label={`Q1 B${BATCH + 1}`} state="planned" rows={4} />
            <BatchTray c={TRAY_AT.form} r={BELT_R + 1.7} h={BELT_H} n={BATCH + 1} label={`Q2 B${BATCH + 1}`} state="planned" rows={4} />
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const fate = useCk((s) => s.fate);
  const set = useCk((s) => s.set);
  const v = useFate(fate);
  const restart = (choice: Fate) => {
    player.reset();
    set({ fate: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows in the table" value={fate === "delete" && v.sealed ? `${ROWS_BEFORE * 2} (modelled)` : fate === "share" ? "not shown" : `${ROWS_BEFORE + (v.sealed ? 24 : 0)}`} />
      <ControlsOverlay>
        <ControlSegmented<Fate> label="The checkpoint" value={fate} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(fate)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const fate = useCk((s) => s.fate);
  const v = useFate(fate);
  const facts: Fact[] = [
    { id: "ck", label: "Checkpoint", value: fate === "keep" ? "kept" : fate === "delete" ? (v.acted ? "deleted" : "kept") : "shared", sub: FROM_DOCS, live: false },
    { id: "start", label: "The restart begins at", value: v.booted ? (fate === "delete" ? "B0 (fresh)" : fate === "keep" ? `B${v.n} (resumes)` : "the docs: never share") : "—", sub: fate === "delete" ? "a complete snapshot of the source" : fate === "keep" ? "where the logbook left off" : "no result shown" },
    { id: "rows", label: "Rows in the table", value: fate === "share" ? "not shown" : fate === "delete" && v.sealed ? ROWS_BEFORE * 2 : ROWS_BEFORE + (v.sealed ? 24 : 0), unit: fate === "share" ? undefined : "rows", sub: "illustrative: 24 rows a batch" },
    { id: "dups", label: "Duplicate rows", value: fate === "delete" ? (v.sealed ? ROWS_BEFORE : "—") : fate === "keep" ? 0 : "not shown", unit: fate === "delete" && v.sealed ? "rows" : undefined, sub: fate === "delete" ? "modelled from the docs" : fate === "keep" ? "resumed, not repeated" : "not run here", better: "lower" },
  ];
  const log = useTimedLog("s8", [
    { at: T.stop, line: "● The stream stops (a deploy)" },
    { at: T.act, line: fate === "keep" ? "● The checkpoint is kept" : fate === "delete" ? "✕ The checkpoint is deleted: the logbook is empty" : "● A second query is pointed at the same checkpoint" },
    { at: T.boot, line: fate === "delete" ? "▲ The query begins fresh: no offsets, no commits" : fate === "keep" ? "● The restart reads the logbook: next is B8" : "⦸ The docs: never share a checkpoint. Nothing is shown" },
    { at: fate === "share" ? undefined : T.seal, line: fate === "delete" ? "✕ The snapshot is written again: duplicates (modelled)" : "✓ B8 committed: each row once" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Checkpoint",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "stop", label: "The stream stops", at: T.stop },
      { id: "act", label: "The checkpoint", at: T.act },
      { id: "restart", label: "Restart", at: T.boot },
      { id: "done", label: "Result", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "batch-tray", "trigger-gate", "table-bay"]), context: [] },
  realNames: REAL_NAMES[8],
};
