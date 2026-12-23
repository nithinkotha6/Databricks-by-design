"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, crewOf, meterAt, poolSlots } from "../dispatch-tower";
import { PACE, SERVERLESS_START, durationOf, fmtMin, horizonOf, runOf, type Perf } from "./model";
import { RunCard, SrvBay, useRestart } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 3 · Mechanism: serverless jobs compute. A crew is handed out of a warm pool, scaled for you; the performance mode trades start-up wait against DBUs. */

const ST = STATIONS.baySrv;
const scn = (perf: Perf) => ({ kind: "serverless" as const, perf, autoscale: { min: 1, max: 8 } });
const REF = runOf({ kind: "job-cluster" });
const HORIZON = Math.max(horizonOf(runOf(scn("standard")), REF), horizonOf(runOf(scn("performance")), REF));
const T = { end: durationOf(HORIZON) } as const;
const booth = crewOf(1).booth;
const pad = poolSlots(1, 4)[1];
const [mc, mr, mh] = meterAt(1);

function useSrv() {
  const perf = useJc((s) => s.perf);
  return { perf, run: runOf(scn(perf)) };
}

function Scene() {
  const { perf, run } = useSrv();
  const items: PlateItem[] = [
    { id: "pool", at: [pad.c1, pad.r0, 0.4], dx: -30, dy: -80, factory: ["WARM POOL", "ALREADY STANDING BY"], technical: ["Serverless compute pool", "managed by Databricks"] },
    { id: "crew", at: [(booth.c0 + booth.c1) / 2, (booth.r0 + booth.r1) / 2, 2.6], dx: -170, dy: -40, factory: ["A CREW, HANDED OUT", "NO CLUSTER TO CONFIGURE"], technical: ["Serverless compute for jobs", "no cluster configuration"] },
    {
      id: "mode",
      at: [booth.c0, booth.r1 + 0.4, 0.4],
      dx: -300,
      dy: 70,
      factory: perf === "performance" ? ["PERFORMANCE-OPTIMIZED", "TYPICALLY UNDER A MINUTE"] : ["STANDARD", "TYPICALLY 4 TO 6 MINUTES"],
      technical: perf === "performance" ? ["performance-optimized (default)", "typically starts in under a minute"] : ["standard mode", "typically starts in 4 to 6 minutes"],
    },
    { id: "meter", at: [mc, mr, mh + 1.2], dx: 40, dy: 4, factory: ["DBU METER", "MODELLED"], technical: ["DBUs consumed", "modelled"] },
  ];
  return (
    <>
      <World>
        <SrvBay run={run} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RunCard
          rows={[
            { run, live: true },
            { run: REF, label: "Job cluster" },
          ]}
          x={50}
          y={600}
          w={570}
          axis={HORIZON}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { perf, run } = useSrv();
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ perf: "performance" });
    schedule(() => restart({ perf: "standard" }), 6000);
  };
  return (
    <>
      <MiniOverlay label="Start-up wait (modelled)" value={fmtMin(run.startupSec)} />
      <ControlsOverlay>
        <ControlSegmented<Perf>
          label="Performance mode"
          value={perf}
          onChange={(v) => restart({ perf: v })}
          options={[
            { value: "performance", label: "Optimized" },
            { value: "standard", label: "Standard" },
          ]}
        />
        <ControlButton onClick={() => restart({ perf })}>Run the night</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { perf, run } = useSrv();
  const facts: Fact[] = [
    { id: "wait", label: "Start-up wait (modelled)", value: fmtMin(run.startupSec), sub: perf === "performance" ? "docs: typically under a minute" : "docs: typically 4 to 6 minutes", better: "lower" },
    { id: "done", label: "Night finished after", value: fmtMin(run.makespanSec), sub: `job cluster: ${fmtMin(REF.makespanSec)}`, better: "lower" },
    { id: "billed", label: "Billed for (modelled)", value: fmtMin(run.billedSec), sub: "task time only: no idle crew" },
    { id: "cost", label: "Cost index (modelled)", value: run.index, sub: perf === "standard" ? "standard mode: fewer DBUs (factor invented)" : "job cluster, shared = 100", better: "lower" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● The run starts: a crew is handed out of the warm pool" },
    { at: Math.round(SERVERLESS_START[perf] * PACE), line: `● The crew is ready after ${fmtMin(run.startupSec)} (modelled)` },
    { at: Math.round((run.startupSec + 200) * PACE), line: "● The crew grows for the heavy tasks and shrinks after them" },
    { at: Math.round(run.makespanSec * PACE), line: "✓ The last task ends: the crew returns to the pool" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Serverless",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "assign", label: "Crew handed out", at: 0 },
      { id: "work", label: "Tasks run", at: Math.round(SERVERLESS_START.standard * PACE) },
      { id: "end", label: "Crew returned", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "standby-pad", "power-meter", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[3],
};
