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
import { BASIS_WORD, breakSchema, classesOf, fixSchema, pt, ROWS_BEFORE, SCHEMA_FIX_INFO, stationOf, TABLE_COLUMNS, type SchemaFix } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AlertRow, NEVER, ResultNote, SchemaReplay } from "./replays";
import { useErr } from "./store";

/* Step 5 · Fix it: evolve deliberately. REAL (captured): mergeSchema adds the new column (old rows read NULL) and does NOT fix a type change (DELTA_FAILED_TO_MERGE_FIELDS); a cast fixes it; overwriteSchema replaces everything. */

const I = 1;
const ST = stationOf(I);
const GO = 400;
const END = GO + 4400;
const OPTIONS: Array<{ value: SchemaFix; label: string }> = [
  { value: "evolve", label: "Evolve column" },
  { value: "typeMerge", label: "Evolve type" },
  { value: "cast", label: "Cast back" },
  { value: "overwrite", label: "Overwrite" },
];
const WROTE: Record<SchemaFix, string> = { evolve: "append · mergeSchema", typeMerge: "append · mergeSchema", cast: "append · cast to double", overwrite: "overwrite · overwriteSchema" };

function useFix() {
  const fix = useErr((s) => s.schemaFix);
  const applied = useErr((s) => s.schemaApplied);
  const run = fixSchema(fix);
  const info = SCHEMA_FIX_INFO[fix];
  const go = applied ? GO : NEVER;
  const doneAt = go + (run.ok ? 3100 : 1600);
  return { fix, applied, run, info, go, doneAt };
}

function Scene() {
  const { fix, run, go, doneAt, info } = useFix();
  const after: AlertState = info.recovers ? "resolved" : run.ok ? "alert" : "failed";
  const slot = useStateAt<AlertState>([[go, "working"], [doneAt, after]], "alert");
  const items: PlateItem[] = [
    { id: "table", at: pt(I, 8.6, 3.2, 0.5), dx: 24, dy: 52, factory: ["THE TEMPLATE: THE TABLE'S SCHEMA"], technical: [`captured copy: ${TABLE_COLUMNS.length} columns, ${ROWS_BEFORE.toLocaleString("en-US")} rows`] },
    { id: "gate", at: pt(I, 4.8, 3.2, 1.6), dx: -150, dy: -52, factory: ["WRITE MEETS TEMPLATE"], technical: ["schema enforcement on write"] },
  ];
  return (
    <>
      <World>
        <AlertRow states={["resolved", slot, "idle", "idle"]} />
        <SchemaReplay i={I} run={run} go={go} wrote={WROTE[fix]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <FixError />
    </>
  );
}

function FixError() {
  const { applied, run } = useFix();
  const first = breakSchema("type");
  if (!applied) return <ErrorLayer title="REAL ERROR · the failure to fix" text={first.c.error?.message ?? null} classes={classesOf(first.c.error)} says="Two changes arrived: a new column and price as a string. Pick a fix and apply it." />;
  return <ErrorLayer title={run.c.error ? "REAL ERROR · after the fix" : "NO ERROR"} text={run.c.error?.message ?? null} classes={classesOf(run.c.error)} says={run.says} empty="The write went through." />;
}

function Overlays() {
  const { fix, applied, run } = useFix();
  const set = useErr((s) => s.set);
  const restart = useRestart<{ schemaFix: SchemaFix; schemaApplied: boolean }>(set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ schemaFix: "evolve", schemaApplied: false });
    schedule(() => restart({ schemaFix: "evolve", schemaApplied: true }), 800);
  };
  return (
    <>
      <MiniOverlay label="Rows in the table" value={applied ? `${ROWS_BEFORE.toLocaleString("en-US")} → ${run.rows.toLocaleString("en-US")}` : ROWS_BEFORE.toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlSegmented<SchemaFix> label="Fix" value={fix} onChange={(v) => set({ schemaFix: v, schemaApplied: false })} options={OPTIONS} />
        <ControlButton onClick={() => restart({ schemaFix: fix, schemaApplied: true })}>{applied ? "Apply again" : "Apply the fix"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fix, applied, run, info, go, doneAt } = useFix();
  const done = useStateAt<"no" | "yes">([[doneAt, "yes"]], "no") === "yes" && applied;
  const e = run.c.error;
  const facts: Fact[] = [
    { id: "fix", label: "Fix chosen", value: applied ? OPTIONS.find((o) => o.value === fix)?.label ?? "—" : "—", sub: applied ? BASIS_WORD[info.basis] : "press Apply the fix" },
    { id: "write", label: "The write", value: done ? (run.ok ? "Went through" : "Refused") : "—", sub: done ? (e ? (e.errorClass ?? "schema mismatch") : "no error") : "after you apply", live: applied && !done },
    { id: "cols", label: "Table columns", value: done ? `${TABLE_COLUMNS.length} → ${run.columns.length}` : `${TABLE_COLUMNS.length}`, sub: done && run.grew ? "channel added; old rows read NULL" : "unchanged" },
    { id: "rows", label: "Rows in the table", value: done ? `${ROWS_BEFORE.toLocaleString("en-US")} → ${run.rows.toLocaleString("en-US")}` : ROWS_BEFORE.toLocaleString("en-US"), sub: done && run.rows < ROWS_BEFORE ? "the old rows are gone" : "captured copy: invented rows" },
  ];
  const log = useTimedLog("s5", [
    { at: applied ? go + 1 : undefined, line: `● Fix chosen: ${info.title}` },
    { at: applied ? go + 1500 : undefined, line: "● The schema check compares the write with the table" },
    { at: applied ? doneAt : undefined, line: run.ok ? "✓ The write goes through" : "✕ The write is refused again" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        applied ? (
          done ? (
            <ResultNote tone={info.verdict === "best" ? "good" : info.verdict === "works" ? "warn" : "bad"} title={info.title} why={info.why} basis={BASIS_WORD[info.basis]} />
          ) : null
        ) : (
          <p className="type-body-l text-text-secondary">Pick a fix, then press Apply the fix.</p>
        )
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Template",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "apply", label: "Apply", at: GO },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-template", "schema-card", "turnstile-gate", "envelope"]), context: [] },
  realNames: REAL_NAMES[5],
};
