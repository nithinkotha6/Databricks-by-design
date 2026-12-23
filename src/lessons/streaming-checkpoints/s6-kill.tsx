"use client";

import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LOGBOOK_AT, pageAt, SINK_TABLE_F, TRAY_AT } from "../conveyor-hall";
import { BATCH, ROWS_AFTER, ROWS_BEFORE } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BELT_VIEW, planOf, RESTART, RunScene, useRun, type Kill } from "./run";
import { useCk } from "./store";

/* Step 6 · Break it — kill the cluster before the sink commit or after it (before commits/7): the restart replays batch 7 and the table gets it once. */

const ST = BELT_VIEW;
const GATE = "restart";
const OPTIONS: Array<{ value: Kill; label: string }> = [
  { value: "before", label: "Before sink" },
  { value: "after", label: "After sink" },
];
const book: [number, number, number] = [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6];
const stamp = pageAt(6);
const crate = (i: number): [number, number, number] => [SINK_TABLE_F.c0 + 0.8 + i * 1.6, 3.1, 0.8];

function Scene() {
  const kill = useCk((s) => s.kill);
  const p = planOf(kill);
  const v = useRun(p);
  const { f } = v;
  const done = f.committed2;
  const items: PlateItem[] = [
    ...(f.crashed && !done ? [{ id: "book", at: book, dx: 46, dy: -16, ring: "var(--danger-text)", factory: [`B${BATCH}: PLANNED,`, "NOT DONE"], technical: [`offsets/${BATCH} exists`, `commits/${BATCH} does not`] } satisfies PlateItem] : []),
    ...(v.down ? [{ id: "down", at: [12.5, 8, 1.3] as const, dx: -170, dy: -48, ring: "var(--danger-text)", factory: ["CLUSTER DOWN"], technical: ["cluster stopped", kill === "before" ? "before the sink commit" : "after the sink commit"] } satisfies PlateItem] : []),
    ...(kill === "before" && f.crashed && !f.sealed2 ? [{ id: "file", at: crate(0), dx: -60, dy: -34, ring: "var(--warning-text)", factory: ["FILE WRITTEN,", "SINK NOT COMMITTED"], technical: ["data file written", "no sink commit yet"] } satisfies PlateItem] : []),
    ...(kill === "after" && f.crashed ? [{ id: "has", at: [stamp[0] + 0.3, stamp[1] + 0.4, 0.3] as const, dx: -150, dy: 56, ring: "var(--success-text)", factory: [`THE SINK HAS B${BATCH}`], technical: ["sink commit recorded", `commits/${BATCH} missing`] } satisfies PlateItem] : []),
    ...(f.formed2 && !done ? [{ id: "same", at: [TRAY_AT.form, 8, 0.8] as const, dx: -60, dy: 70, ring: "var(--info-text)", factory: ["SAME OFFSETS,", "PLANNED AGAIN"], technical: [`offsets/${BATCH} read, not rewritten`, "batch replays"] } satisfies PlateItem] : []),
    ...(f.skipped2 ? [{ id: "skip", at: [SINK_TABLE_F.c0 - 0.2, 8, 0.8] as const, dx: -170, dy: -36, ring: "var(--skipped-text)", factory: ["ALREADY COMMITTED:", "SKIPPED"], technical: ["sink has this batch", "skip: nothing written"] } satisfies PlateItem] : []),
    ...(kill === "before" && f.sealed2 ? [{ id: "once", at: [SINK_TABLE_F.c0 - 0.2, 8, 0.8] as const, dx: -170, dy: -36, ring: "var(--success-text)", factory: ["COMMITTED ONCE"], technical: ["sink commit recorded", "written once"] } satisfies PlateItem] : []),
    ...(kill === "before" && f.sealed2 ? [{ id: "orphan", at: crate(0), dx: -60, dy: -34, ring: "var(--warning-text)", factory: ["ORPHAN FILE:", "NO COMMIT NAMES IT"], technical: ["orphan data file", "readers never see it"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunScene p={p} v={v} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const kill = useCk((s) => s.kill);
  const set = useCk((s) => s.set);
  const { waiting } = useGate(GATE);
  const v = useRun(planOf(kill));
  const restart = (choice: Kill) => {
    player.reset();
    set({ kill: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cluster" value={v.down || waiting ? "DOWN" : v.f.restarted ? "restarted" : "running"} />
      <ControlsOverlay>
        <ControlSegmented<Kill> label="Kill the cluster" value={kill} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => player.release(GATE)} disabled={!waiting}>
          Restart the cluster
        </ControlButton>
        <ControlButton onClick={() => restart(kill)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const kill = useCk((s) => s.kill);
  const p = planOf(kill);
  const { f } = useRun(p);
  const settled = kill === "before" ? f.sealed2 : f.skipped2;
  const facts: Fact[] = [
    { id: "cluster", label: "Cluster", value: f.crashed && !f.booted ? "down" : f.restarted ? "restarted" : "running", sub: kill === "before" ? "killed before the sink commit" : "killed after the sink commit", live: !f.crashed },
    { id: "rows", label: "Rows in the table", value: settled ? ROWS_AFTER : ROWS_BEFORE + (kill === "after" && f.crashed ? 24 : 0), unit: "rows", sub: settled ? "batch 7 counted once" : "illustrative: 24 a batch", live: !settled },
    { id: "dups", label: "Duplicate rows", value: 0, unit: "rows", sub: "same as the captured replays", better: "lower" },
    { id: "orphans", label: "Orphan files", value: kill === "before" && f.written ? 1 : 0, sub: kill === "before" ? "written, never committed" : "none: the sink had it", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: p.plan, line: `● offsets/${BATCH} written: B${BATCH} is planned` },
    { at: p.crash, line: `✕ The cluster dies ${kill === "before" ? "before" : "after"} the sink commit` },
    { at: p.restart + 300, line: `● Restart: B${BATCH} is planned but not done` },
    { at: p.form2, line: `● B${BATCH} runs again with the same offsets` },
    { at: kill === "before" ? p.seal2 : p.skip2, line: kill === "before" ? "✓ Sink commit: batch 7 written once" : "⦸ The sink has batch 7: skipped" },
    { at: p.commit2, line: `✓ commits/${BATCH} written · each row once` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Gate",
  script: {
    duration: RESTART + 6100,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Planned", at: 400 },
      { id: "run", label: "On the line", at: 900 },
      { id: "restart", label: "Restart", at: RESTART - 20, gate: GATE, soft: true },
      { id: "replay", label: "Replay B7", at: RESTART + 600 },
      { id: "done", label: "Done", at: RESTART + 5100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "batch-tray", "trigger-gate", "ledger", "table-bay"]), context: [] },
  realNames: REAL_NAMES[6],
};
