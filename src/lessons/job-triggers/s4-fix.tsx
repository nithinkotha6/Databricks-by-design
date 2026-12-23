"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GATE_C } from "../dispatch-tower";
import { useRestart } from "./hooks";
import { arrOf, CRONS, endOf, PAT_OPTIONS, reactive, ST, scheduled, T0, tOf, TABLE, type Pat } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { DayChart, doneText, Night } from "./scene";
import { useTrig } from "./store";

/* Step 4 · Fix it: file-arrival and table-update triggers start the run from the data; the wait after last change turns a batch into one run. */

const STN = ST.mid;
const WAITS = [60, 300, 900] as const;
type Source = "file-arrival" | "table-update";

function useFix() {
  const source = useTrig((s) => s.source);
  const pat = useTrig((s) => s.pat4);
  const wait = useTrig((s) => s.wait);
  const arr = arrOf(pat);
  const sim = reactive(source, arr, wait);
  const base = scheduled(CRONS.daily, arr);
  return { source, pat, wait, arr, sim, base };
}

function Scene() {
  const { source, wait, arr, sim, base } = useFix();
  const file = source === "file-arrival";
  const items: PlateItem[] = [
    { id: "files", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, factory: [file ? "DOORBELL: NEW FILE" : "FILES LAND"], technical: [file ? "file arrival trigger" : "illustrative arrivals"] },
    ...(file ? [] : [{ id: "ledger", at: [50.8, 11.4, 2.2] as const, dx: -120, dy: -6, factory: ["LEDGER WATCHER"], technical: ["table update trigger", TABLE] }]),
    { id: "wait", at: file ? [GATE_C, 6, 1.0] : [50.8, 11.4, 0.4], dx: file ? -330 : -20, dy: file ? 70 : 60, factory: [`WAITS ${wait / 60} MIN AFTER THE LAST CHANGE`], technical: [`wait_after_last_change_seconds = ${wait}`] },
  ];
  return (
    <>
      <World>
        <Night show={[source]} sims={source === "file-arrival" ? { "file-arrival": sim } : { "table-update": sim }} arr={arr} watch={source} bell={file} />
      </World>
      <DayChart
        rows={[
          { id: "reactive", label: file ? "Doorbell" : "Ledger watcher", sub: `${file ? "file arrival" : "table update"} · wait ${wait / 60} min`, sim, hi: true },
          { id: "schedule", label: "Clock tower", sub: "03:00 daily (step 3)", sim: base },
        ]}
        arr={arr}
      />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { source, pat, wait, sim } = useFix();
  const restart = useRestart();
  const runs = sim.usefulRuns + sim.wastedRuns;
  return (
    <>
      <MiniOverlay label="Runs · done by" value={`${runs} · ${doneText(sim)}`} />
      <ControlsOverlay>
        <ControlSegmented<Source>
          label="What-if · Trigger"
          value={source}
          onChange={(v) => restart({ source: v })}
          options={[
            { value: "file-arrival", label: "File arrival" },
            { value: "table-update", label: "Table update" },
          ]}
        />
        <ControlSegmented<Pat> label="What-if · Files land" value={pat} onChange={(v) => restart({ pat4: v })} options={PAT_OPTIONS} />
        <ControlSegmented<string>
          label="What-if · Wait after last change"
          value={String(wait)}
          onChange={(v) => restart({ wait: Number(v) })}
          options={WAITS.map((w) => ({ value: String(w), label: `${w / 60} min` }))}
        />
        <ShowMeLink onClick={() => restart({ pat4: "bursty", wait: wait === 60 ? 300 : 60 })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { source, arr, sim, base } = useFix();
  const runs = sim.usefulRuns + sim.wastedRuns;
  const file = source === "file-arrival";
  const log = useTimedLog("s4", [
    { at: T0, line: "● The upstream files are late again: they land after 4 a.m." },
    { at: tOf(arr[0]?.minute ?? 0), line: file ? "● The doorbell rings: the trigger sees a new file" : "● A file lands; the upstream job commits the table a few minutes later" },
    { at: tOf(sim.runs[0]?.startMin ?? 0), line: `✓ A run starts on the data: ${sim.runs[0]?.files ?? 0} ${sim.runs[0]?.files === 1 ? "file" : "files"}` },
    { at: tOf(Math.min(480, sim.doneByMin)), line: sim.meetsDeadline ? "✓ Everything is in before the reports at 8:00" : "▲ Some files are still waiting at 8:00" },
  ]);
  const facts: Fact[] = [
    { id: "runs", label: "Runs", value: runs, sub: `${sim.wastedRuns} with nothing new (modelled)` },
    { id: "wait", label: "Average wait for a file", value: `${Math.round(sim.lagMin.avg)} min`, sub: `longest ${Math.round(sim.lagMin.max)} min · schedule: ${Math.round(base.lagMin.avg)} min` },
    { id: "done", label: "Done by", value: doneText(sim), sub: sim.meetsDeadline ? "before the reports at 8:00" : "after the reports at 8:00" },
    { id: "base", label: "3 a.m. schedule, done by", value: doneText(base), sub: base.meetsDeadline ? "before 8:00 on this night" : "misses 8:00 on this night" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: STN,
  zone: "Run on data",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "The night", at: T0 },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["doorbell", "ledger-watcher", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[4],
};
