"use client";

import { usePassedEach } from "../conveyor-hall";
import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ModesCard } from "./cards";
import { Hall } from "./hall";
import { CYCLE, LEAD, modeRun, verdictOf, type TrayPlan } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream, type OutMode, type QueryKind } from "./store";
import { ST, stopAt } from "./world";

/* Step 4 · Mechanism — what a real run handed the sink in each batch, per output mode; append on an aggregation is refused when the query starts. */

const T = { end: LEAD + 3 * CYCLE + 1800 } as const;

const MODE_TEXT: Record<OutMode, { factory: string[]; technical: string[] }> = {
  append: { factory: ["APPEND", "ONLY NEW ROWS LAND"], technical: ['outputMode("append")', "rows added since the last batch"] },
  update: { factory: ["UPDATE", "ONLY CHANGED ROWS LAND"], technical: ['outputMode("update")', "rows changed since the last batch"] },
  complete: { factory: ["COMPLETE", "THE WHOLE RESULT, EVERY BATCH"], technical: ['outputMode("complete")', "the whole result table"] },
};

function useRun() {
  const query = useStream((s) => s.query);
  const mode = useStream((s) => s.mode);
  const run = modeRun(query, mode);
  const trays: TrayPlan[] =
    run && !run.error
      ? run.batches.map((b, i) => ({ n: b.batchId, rows: b.numInputRows, t0: LEAD + i * CYCLE, crates: query === "count" ? [2, 1, 1][i] ?? 0 : b.rowsEmitted }))
      : [];
  const shown = usePassedEach(trays.map((t) => t.t0 + CYCLE)).filter(Boolean).length;
  return { query, mode, run, trays, shown, verdict: verdictOf(query, mode) };
}

function Scene() {
  const { query, mode, run, trays, shown, verdict } = useRun();
  const refused = verdict === "refused";
  const items: PlateItem[] = [
    refused
      ? { id: "gate", at: stopAt("gate", 1.3), dx: -150, dy: 78, ring: "var(--danger-text)", factory: ["REFUSED AT START", "NO TRAY IS EVER RELEASED"], technical: ["Query refused to start", "UNSUPPORTED_OPERATION"] }
      : { id: "sink", at: stopAt("sink", 0.8), dx: 14, dy: -64, ...MODE_TEXT[mode] },
  ];
  return (
    <>
      <World>
        <Hall key={`${query}-${mode}`} trays={trays} failed={refused} steps={["read", query === "count" ? "count" : "filter", "write"]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <ModesCard query={query} mode={mode} run={run} verdict={verdict} shown={shown} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { query, mode, run, verdict } = useRun();
  const set = useStream((s) => s.set);
  const apply = (patch: { query?: QueryKind; mode?: OutMode }) => {
    const cur = useStream.getState();
    player.reset();
    set({ query: cur.query, mode: cur.mode, ...patch });
    player.play();
  };
  const showMe = () => {
    const seq: Array<{ query: QueryKind; mode: OutMode }> = [
      { query: "count", mode: "append" },
      { query: "count", mode: "update" },
      { query: "count", mode: "complete" },
      { query: "filter", mode: "append" },
    ];
    seq.forEach((s, i) => schedule(() => apply(s), i * 4200));
  };
  const sent = verdict === "refused" ? "refused" : run ? run.batches.map((b) => b.rowsEmitted).join(" · ") : "not captured";
  return (
    <>
      <MiniOverlay label="Rows sent per batch" value={sent} />
      <ControlsOverlay>
        <ControlSegmented<QueryKind>
          label="Query"
          value={query}
          onChange={(v) => apply({ query: v, mode: v === "filter" ? "append" : "update" })}
          options={[
            { value: "count", label: "Count" },
            { value: "filter", label: "Filter" },
          ]}
        />
        <ControlSegmented<OutMode>
          label="Output mode"
          value={mode}
          onChange={(v) => apply({ mode: v })}
          options={[
            { value: "append", label: "Append" },
            { value: "update", label: "Update" },
            { value: "complete", label: "Complete" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { query, mode, run, verdict } = useRun();
  const emitted = run && !run.error ? run.batches.map((b) => b.rowsEmitted) : [];
  const facts: Fact[] = [
    { id: "query", label: "Query", value: query === "count" ? "Count by region" : "Filter", sub: query === "count" ? "an aggregation, no watermark" : "price >= 30, no aggregation" },
    { id: "mode", label: "Output mode", value: mode, sub: verdict === "refused" ? "refused by the engine" : verdict === "captured" ? "captured, real run" : verdict === "documented-ok" ? "allowed (docs), not captured" : "not supported (docs)" },
    { id: "rows", label: "Rows sent per batch", value: emitted.length ? emitted.join(" · ") : "none", sub: emitted.length ? `${emitted.reduce((a, b) => a + b, 0)} rows in total` : "no batch ran" },
    { id: "result", label: "Result table at the end", value: query === "count" ? "4 regions" : "all matches", sub: mode === "complete" ? "re-sent whole, every batch" : mode === "update" ? "only changed rows re-sent" : "rows are sent once" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: `● ${query === "count" ? "Count by region" : "Filter"} in ${mode} mode` },
    { at: LEAD + CYCLE, line: verdict === "refused" ? "▲ The engine refused to start: append cannot hold counts that change" : emitted.length ? `● Batch by batch the sink received ${emitted.join(", ")} rows` : "● Not captured: the docs' rule is on the card" },
    { at: LEAD + 3 * CYCLE, line: verdict === "refused" ? "✓ No batch ran: nothing reached the sink" : emitted.length ? "✓ Same query, different promise to the sink" : "✓ The mode must fit the query" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Sink",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "mode", label: "Pick a mode", at: 0 },
      { id: "batches", label: "Batches", at: LEAD },
      { id: "done", label: "Result", at: LEAD + 3 * CYCLE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "batch-tray", "trigger-gate"]), context: [] },
  realNames: REAL_NAMES[4],
};
