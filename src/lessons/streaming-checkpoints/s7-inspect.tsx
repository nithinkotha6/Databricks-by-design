"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LOGBOOK_AT, SINK_TABLE_F, TRAY_AT } from "../conveyor-hall";
import { BATCH, CAPTURED_BATCH, OFFSETS_UNCHANGED, REPLAY_AFTER, ROWS_AFTER } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BELT_VIEW_RAISED, planOf, RunScene, useRun } from "./run";
import { commitsTab, offsetsTab, replayTab } from "./drawer";

/* Step 7 · Inspect — the crash left offsets/7 and no commits/7: the real files and replay results from the captured run (batch 3 there), and the replay in our story. */

const ST = BELT_VIEW_RAISED;
const P = planOf("after", "restart");
const book: [number, number, number] = [LOGBOOK_AT[0], LOGBOOK_AT[1], LOGBOOK_AT[2] + 2.6];
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const v = useRun(P);
  const { f } = v;
  const items: PlateItem[] = [
    ...(!f.committed2 ? [{ id: "book", at: book, dx: 46, dy: -16, ring: "var(--danger-text)", factory: [`B${BATCH}: PLANNED,`, "NOT DONE"], technical: [`offsets/${BATCH} exists`, `commits/${BATCH} does not`] } satisfies PlateItem] : []),
    ...(f.formed2 && !f.skipped2 ? [{ id: "same", at: [TRAY_AT.form, 8, 0.8] as const, dx: -60, dy: 70, ring: "var(--info-text)", factory: ["SAME OFFSETS,", "PLANNED AGAIN"], technical: [`offsets/${BATCH} read again`, "same source offsets"] } satisfies PlateItem] : []),
    ...(f.skipped2 ? [{ id: "skip", at: [SINK_TABLE_F.c0 - 0.2, 8, 0.8] as const, dx: -170, dy: -36, ring: "var(--skipped-text)", factory: ["ALREADY COMMITTED:", "SKIPPED"], technical: ["sink has this batch", "0 duplicates"] } satisfies PlateItem] : []),
    ...(f.committed2 ? [{ id: "done", at: book, dx: 46, dy: -16, ring: "var(--success-text)", factory: [`commits/${BATCH} WRITTEN`], technical: [`commits/${BATCH} written`, "no duplicates"] } satisfies PlateItem] : []),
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
  return (
    <>
      <MiniOverlay label="Duplicate rows" value="0" />
      <ControlsOverlay>
        <ShowMeLink onClick={open}>Open the real files</ShowMeLink>
      </ControlsOverlay>
      <InspectDrawer title="Captured replay: offsets, commits and results" tabs={[offsetsTab(), commitsTab(), replayTab()]} />
    </>
  );
}

function Panel() {
  const { f } = useRun(P);
  const facts: Fact[] = [
    { id: "offsets", label: `offsets/${CAPTURED_BATCH} after the restart`, value: OFFSETS_UNCHANGED ? "unchanged" : "changed", sub: "captured run: same text as before the crash" },
    { id: "dups", label: "Duplicate rows (captured)", value: REPLAY_AFTER.observed.duplicateRowsInSinkLog, unit: "rows", sub: "both crash moments", better: "lower" },
    { id: "replayed", label: "Batch replayed", value: `B${BATCH}`, sub: f.committed2 ? "done: commits/7 written" : f.formed2 ? "running again" : "planned, not done", live: !f.committed2 },
    { id: "table", label: "Rows in our table", value: ROWS_AFTER, unit: "rows", sub: "illustrative: each row once" },
  ];
  const log = useTimedLog("s7", [
    { at: 0, line: `● offsets/${BATCH} exists, commits/${BATCH} does not` },
    { at: P.form2, line: "● Restart: the same offsets come back" },
    { at: P.skip2, line: "✓ The sink skips the batch it already has" },
    { at: P.commit2, line: `✓ commits/${BATCH} written: no duplicates` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the real files" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Gate",
  script: {
    duration: P.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "left", label: "What the crash left", at: 0 },
      { id: "replay", label: "Replay B7", at: P.form2 },
      { id: "skip", label: "Sink skips it", at: P.skip2 },
      { id: "done", label: "Done", at: P.commit2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "batch-tray", "ledger", "trigger-gate"]), context: [] },
  realNames: REAL_NAMES[7],
};
