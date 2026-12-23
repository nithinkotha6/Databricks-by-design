"use client";

import { Screen, World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, crewOf, meterAt } from "../dispatch-tower";
import { PACE, TERM_SEC, durationOf, fmtMin, horizonOf, runOf } from "./model";
import { plural } from "../ledger-room/artifacts";
import { JobBay, RunCard, useRestart } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 5 · Mechanism: reusing one cluster across the tasks in a job (a shared job cluster) against a cluster for each task. */

const ST = STATIONS.bayJob;
const SHARED = runOf({ kind: "job-cluster", share: true });
const OWN = runOf({ kind: "job-cluster", share: false });
const HORIZON = horizonOf(SHARED, OWN);
const T = { end: durationOf(HORIZON) } as const;
const booth = crewOf(0).booth;
const [mc, mr, mh] = meterAt(0);

function useShare() {
  const share = useJc((s) => s.share);
  return { share, run: share ? SHARED : OWN };
}

function Scene() {
  const { share, run } = useShare();
  const n = run.clusters.length;
  const items: PlateItem[] = [
    { id: "count", at: [(booth.c0 + booth.c1) / 2, (booth.r0 + booth.r1) / 2, 2.6], dx: -170, dy: -40, factory: [`${n} ${plural(n, "CLUSTER")} HIRED`, share ? "ONE START-UP FOR ALL TASKS" : "A START-UP FOR EACH TASK"], technical: [`${n} ${plural(n, "job cluster")} created`, share ? "one shared job cluster" : "one per task"] },
    { id: "meter", at: [mc, mr, mh + 1.2], dx: 20, dy: -34, factory: ["DBU METER", "MODELLED"], technical: ["DBUs consumed", "modelled"] },
  ];
  return (
    <>
      <World>
        <JobBay run={run} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RunCard
          rows={[
            { run: SHARED, live: share, label: "One shared cluster" },
            { run: OWN, live: !share, label: "A cluster per task" },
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
  const { share, run } = useShare();
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ share: true });
    schedule(() => restart({ share: false }), 6000);
  };
  return (
    <>
      <MiniOverlay label="Clusters started" value={String(run.clusters.length)} />
      <ControlsOverlay>
        <Switch label="One cluster for all tasks" checked={share} onChange={(v) => restart({ share: v })} />
        <ControlButton onClick={() => restart({ share })}>Run the night</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { share, run } = useShare();
  const facts: Fact[] = [
    { id: "clusters", label: "Clusters started", value: run.clusters.length, sub: share ? "one start-up for the whole run" : "one start-up for each task", better: "lower" },
    { id: "done", label: "Night finished after", value: fmtMin(run.makespanSec), sub: `${share ? "shared" : "own clusters"} (modelled)`, better: "lower" },
    { id: "billed", label: "Cluster time billed (modelled)", value: fmtMin(run.billedSec), sub: share ? "one cluster, up for the whole run" : "summed over the clusters", better: "lower" },
    { id: "cost", label: "Cost index (modelled)", value: run.index, sub: "job cluster, shared = 100", better: "lower" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: "● The run starts" },
    { at: 2, line: share ? "● The first task starts the shared cluster" : "● The first task starts its own cluster" },
    { at: Math.round(run.startupSec * PACE), line: share ? "● Later tasks start at once on the same cluster" : "▲ Every later task waits for another start-up" },
    { at: Math.round(run.makespanSec * PACE), line: "✓ The last task ends" },
    { at: Math.round((run.makespanSec + TERM_SEC) * PACE), line: share ? "● The shared cluster terminates after the final task" : "● Each cluster terminated after its task" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Shared cluster",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "First task", at: 0 },
      { id: "ready", label: "Crew ready", at: Math.round(270 * PACE) },
      { id: "end", label: "Last task", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "power-meter", "dispatch-board", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
