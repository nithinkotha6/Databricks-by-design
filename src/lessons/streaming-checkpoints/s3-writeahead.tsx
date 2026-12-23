"use client";

import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LOGBOOK_AT, SINK_TABLE_F } from "../conveyor-hall";
import { BATCH, storyOffsets } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BELT_VIEW, planOf, RunScene, useRun } from "./run";

/* Step 3 · Mechanism — write-ahead: offsets/7 is written first, the learner releases the tray, the batch runs, the sink commits, commits/7 comes last. */

const ST = BELT_VIEW;
const P = planOf(null);
const GATE = "go";
const book: [number, number, number] = [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6];

function Scene() {
  const v = useRun(P);
  const { f } = v;
  const items: PlateItem[] = [
    { id: "w1", at: book, dx: 46, dy: -16, ring: f.committed ? undefined : "var(--focus-ring)", factory: ["1 · WRITE IT DOWN FIRST"], technical: [`offsets/${BATCH} written`, storyOffsets] },
    ...(!f.opened ? [{ id: "wait", at: [12.5, 8, 1.3] as const, dx: -170, dy: -48, factory: ["GATE CLOSED", "nothing has run yet"], technical: ["batch not started", "plan is on disk"] }] : []),
    ...(f.opened && !f.sealed ? [{ id: "w2", at: [20, 8, 0.6] as const, dx: -30, dy: 70, factory: ["2 · RUN THE PLAN"], technical: ["process the batch", "same plan, new rows"] }] : []),
    ...(f.sealed ? [{ id: "w3", at: [SINK_TABLE_F.c0 + 2, SINK_TABLE_F.r1 + 0.4, 0.4] as const, dx: -20, dy: 52, factory: ["3 · COMMIT TO THE SINK"], technical: ["sink commit", "the batch is in the table"] }] : []),
    ...(f.committed ? [{ id: "w4", at: [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.2] as const, dx: -150, dy: 70, ring: "var(--success-text)", factory: ["4 · MARK IT DONE"], technical: [`commits/${BATCH} written`, "last, after the sink"] }] : []),
  ];
  return (
    <>
      <World>
        <RunScene p={P} v={v} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { waiting } = useGate(GATE);
  const v = useRun(P);
  return (
    <>
      <MiniOverlay label="Order so far" value={v.f.committed ? "plan · run · sink · done" : v.f.sealed ? "plan · run · sink" : v.f.opened ? "plan · run" : "plan"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.release(GATE)} disabled={!waiting}>
          Release the tray
        </ControlButton>
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const v = useRun(P);
  const { f } = v;
  const facts: Fact[] = [
    { id: "planned", label: `offsets/${BATCH}`, value: f.planned ? "written" : "—", sub: f.opened ? "before any row ran" : "the plan is on disk", live: !f.planned },
    { id: "run", label: "Rows processed", value: f.sealed ? 24 : 0, unit: "rows", sub: "illustrative: 24 a batch" },
    { id: "sink", label: "Sink commit", value: f.sealed ? "done" : "—", sub: f.sealed ? `table version 212 (illustrative)` : "after the plan has run" },
    { id: "commit", label: `commits/${BATCH}`, value: f.committed ? "written" : "—", sub: f.committed ? "last of the four" : "comes last", live: !f.committed },
  ];
  const log = useTimedLog("s3", [
    { at: P.plan, line: `● offsets/${BATCH} written: B${BATCH} is planned` },
    { at: P.open, line: "● The gate opens: the plan runs on the rows" },
    { at: P.seal, line: "● The batch is committed to the sink" },
    { at: P.commit, line: `✓ commits/${BATCH} written: B${BATCH} is done` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Gate",
  script: {
    duration: P.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Write it down", at: P.plan },
      { id: "go", label: "Release the tray", at: P.open - 20, gate: GATE, soft: true },
      { id: "sink", label: "Sink commit", at: P.seal },
      { id: "done", label: "Mark it done", at: P.commit },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "batch-tray", "trigger-gate", "offset-tick"]), context: [] },
  realNames: REAL_NAMES[3],
};
