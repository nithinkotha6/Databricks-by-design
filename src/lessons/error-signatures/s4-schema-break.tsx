"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { useStateAt, type AlertState } from "../repair-bay";
import { ErrorLayer, useRestart } from "./common";
import { breakSchema, classesOf, pt, ROWS_BEFORE, stationOf, TABLE_COLUMNS, type SchemaBreak } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, SchemaReplay } from "./replays";
import { useErr } from "./store";

/* Step 4 · Break it: a source changes. REAL (captured): the new column and the type change are refused (AnalysisException); a dropped column appends with NULLs; a MERGE with SET * leaves a new column out unless autoMerge is on. */

const I = 1;
const ST = stationOf(I);
const GO = 400;
const T = { check: GO + 1500, land: GO + 3000, end: GO + 4200 } as const;
const OPTIONS: Array<{ value: SchemaBreak; label: string }> = [
  { value: "new", label: "New column" },
  { value: "dropped", label: "Dropped" },
  { value: "type", label: "Type change" },
  { value: "merge", label: "MERGE" },
];
const WROTE: Record<SchemaBreak, string> = { new: "append · channel added", dropped: "append · region dropped", type: "append · price as string", merge: "MERGE UPDATE SET *" };

function useBreak() {
  const brk = useErr((s) => s.brk);
  return { brk, run: breakSchema(brk) };
}

function Scene() {
  const { brk, run } = useBreak();
  const slot = useStateAt<AlertState>([[GO, "working"], [T.check + 100, run.ok ? "idle" : "alert"]], "alert");
  const items: PlateItem[] = [
    { id: "table", at: pt(I, 8.6, 3.2, 0.5), dx: 24, dy: 52, factory: ["THE TEMPLATE: THE TABLE'S SCHEMA"], technical: [`captured copy: ${TABLE_COLUMNS.length} columns, ${ROWS_BEFORE.toLocaleString("en-US")} rows`] },
    { id: "gate", at: pt(I, 4.8, 3.2, 1.6), dx: -150, dy: -52, factory: ["WRITE MEETS TEMPLATE"], technical: ["schema enforcement on write"] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", slot, "idle", "idle"]} />
        <SchemaReplay i={I} run={run} go={GO} wrote={WROTE[brk]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <ErrorLayer
        title={run.c.error ? "REAL ERROR · the write" : "NO ERROR"}
        text={run.c.error?.message ?? null}
        classes={classesOf(run.c.error)}
        says={run.says}
        empty="Nothing was raised: the problem is in the data, not in a log."
      />
    </>
  );
}

function Overlays() {
  const { brk } = useBreak();
  const word = useBreakWord();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ brk: SchemaBreak }>(set);
  const schedule = useSchedule();
  const showMe = () => OPTIONS.forEach((o, k) => schedule(() => restart({ brk: o.value }), 200 + k * 5000));
  return (
    <>
      <MiniOverlay label="Write to the table" value={word} />
      <ControlsOverlay>
        <ControlSegmented<SchemaBreak> label="What changed at the source" value={brk} onChange={(v) => restart({ brk: v })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ brk })}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function useBreakWord(): string {
  const { run } = useBreak();
  const done = useStateAt<"no" | "yes">([[T.check, "yes"]], "no") === "yes";
  return done ? (run.ok ? "Went through" : "Refused") : "Checking…";
}

function Panel() {
  const { run } = useBreak();
  const done = useStateAt<"no" | "yes">([[T.land, "yes"]], "no") === "yes";
  const checked = useStateAt<"no" | "yes">([[T.check, "yes"]], "no") === "yes";
  const e = run.c.error;
  const facts: Fact[] = [
    { id: "write", label: "The write", value: checked ? (run.ok ? "Went through" : "Refused") : "—", sub: run.ok ? "no error was raised" : "nothing was written", live: !checked },
    { id: "class", label: "Error class", value: checked ? (e ? (e.pythonClass.split(".").pop() ?? "—") : "none") : "—", sub: checked && e?.errorClass ? e.errorClass : "no error was raised" },
    { id: "cols", label: "Table columns", value: checked ? `${TABLE_COLUMNS.length} → ${run.columns.length}` : `${TABLE_COLUMNS.length}`, sub: run.grew ? "a column was added" : "unchanged" },
    { id: "rows", label: "Rows in the table", value: done ? `${ROWS_BEFORE.toLocaleString("en-US")} → ${run.rows.toLocaleString("en-US")}` : ROWS_BEFORE.toLocaleString("en-US"), sub: "captured copy: invented rows" },
  ];
  const log = useTimedLog("s4", [
    { at: GO + 300, line: "● A parcel with a changed schema rides to the table" },
    { at: T.check, line: "● The schema check compares it with the table" },
    { at: T.check + 1, line: run.ok ? `✓ The write goes through: ${run.says}` : "✕ The write is refused: schema mismatch" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ride", label: "Ride", at: GO + 300 },
      { id: "check", label: "Check", at: T.check },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-template", "schema-card", "turnstile-gate", "envelope"]), context: [] },
  realNames: REAL_NAMES[4],
};
