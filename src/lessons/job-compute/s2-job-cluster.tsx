"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, crewOf, meterAt } from "../dispatch-tower";
import { PACE, TERM_SEC, durationOf, fmtDbu, fmtMin, horizonOf, runOf } from "./model";
import { JobBay, RunCard, useRestart } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 2 · Mechanism: a job cluster is created per run and terminated after. The boot bar fills, the tasks run, the crew lifts off. */

const ST = STATIONS.bayJob;
const WORKERS = [2, 4, 8] as const;
const HORIZON = Math.max(...WORKERS.map((w) => horizonOf(runOf({ kind: "job-cluster", workers: w }))));
const T = { end: durationOf(HORIZON) } as const;
const booth = crewOf(0).booth;
const [mc, mr, mh] = meterAt(0);

function useJob() {
  const workers = useJc((s) => s.workers);
  return { workers, run: runOf({ kind: "job-cluster", workers }) };
}

function Scene() {
  const { workers, run } = useJob();
  const items: PlateItem[] = [
    { id: "driver", at: [(booth.c0 + booth.c1) / 2, (booth.r0 + booth.r1) / 2, 2.6], dx: -150, dy: -40, factory: ["CONTROL BOOTH", "THE DRIVER"], technical: ["Driver node", "runs the Spark driver"] },
    { id: "workers", at: [booth.c1 + 2.6, booth.r0 + 1.5, 1.8], dx: 60, dy: -78, factory: [`${workers} WORKERS HIRED`], technical: [`${workers} workers`, "Standard_E8ds_v4"] },
    { id: "meter", at: [mc, mr, mh + 1.2], dx: 20, dy: -34, factory: ["DBU METER", "MODELLED"], technical: ["DBUs consumed", "modelled"] },
  ];
  return (
    <>
      <World>
        <JobBay run={run} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RunCard rows={[{ run, live: true }]} x={50} y={640} w={570} axis={HORIZON} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { workers, run } = useJob();
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ workers: 4 });
    schedule(() => restart({ workers: 2 }), 6000);
  };
  return (
    <>
      <MiniOverlay label="Night total (modelled)" value={`${fmtDbu(run.dbu)} DBU`} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Workers hired" value={String(workers)} onChange={(v) => restart({ workers: Number(v) })} options={WORKERS.map((w) => ({ value: String(w), label: `${w} workers` }))} />
        <ControlButton onClick={() => restart({ workers })}>Run the night</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { workers, run } = useJob();
  const facts: Fact[] = [
    { id: "wait", label: "Start-up wait (modelled)", value: fmtMin(run.startupSec), sub: "no task can start before the crew is up", better: "lower" },
    { id: "done", label: "Night finished after", value: fmtMin(run.makespanSec), sub: `${workers} workers (modelled)`, better: "lower" },
    { id: "billed", label: "Crew billed for", value: fmtMin(run.billedSec), sub: "from start to termination" },
    { id: "cost", label: "Cost index (modelled)", value: run.index, sub: "job cluster, shared, 4 workers = 100", better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● The run starts: a job cluster is hired" },
    { at: 2, line: `● The boot bar fills: ${workers} workers and a driver start` },
    { at: Math.round(run.startupSec * PACE), line: "● The crew is ready: the first task begins" },
    { at: Math.round(run.makespanSec * PACE), line: "✓ The last task ends: the cluster terminates" },
    { at: Math.round((run.makespanSec + TERM_SEC) * PACE), line: "● Nothing is left running, nothing is billed" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Job cluster",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "hire", label: "Hired", at: 0 },
      { id: "ready", label: "Crew ready", at: Math.round(270 * PACE) },
      { id: "end", label: "Terminated", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "power-meter", "control-booth", "worker-bot", "workstation"]), context: [] },
  realNames: REAL_NAMES[2],
};
