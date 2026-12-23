"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { STATIONS, crewOf, meterAt, userSpot } from "../dispatch-tower";
import { TERM_SEC, durationOf, fmtMin, horizonOf, runOf } from "./model";
import { AllBay, JobBay, RunCard, useRestart } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 4 · Break it: production on an all-purpose cluster. Notebook users slow the job, the cluster stays up and billed after it, and the rate is different (modelled higher here). */

const ST = STATIONS.bayAll;
const PACE4 = 2.5;
const IDLES = [10, 30, 60] as const;
const JOB = runOf({ kind: "job-cluster" });
const HORIZON = horizonOf(runOf({ kind: "all-purpose", neighbours: 4, idleMin: 60 }), JOB);
const T = { end: durationOf(HORIZON, PACE4) } as const;
const lay = crewOf(2);
const [mc, mr, mh] = meterAt(2);

function useProd() {
  const prod = useJc((s) => s.prod);
  const users = useJc((s) => s.users);
  const idle = useJc((s) => s.idle);
  const ap = runOf({ kind: "all-purpose", neighbours: users, idleMin: idle });
  return { prod, users, idle, ap, onAll: prod === "all-purpose", run: prod === "all-purpose" ? ap : JOB };
}

function Scene() {
  const { users, ap, onAll, run } = useProd();
  const [ux, uy] = userSpot(2, 0);
  const items: PlateItem[] = [
    ...(onAll && users > 0 ? [{ id: "users", at: [ux, uy, 0.4] as const, dx: -170, dy: 46, factory: ["NOISY NEIGHBOURS", "SAME CORES, SLOWER JOB"], technical: [`${users} notebook ${users === 1 ? "user" : "users"}`, "compete for the same cores"] }] : []),
    ...(onAll ? [{ id: "idle", at: [lay.booth.c0 + 1, lay.booth.r1 + 5.2, 0.2] as const, dx: 60, dy: 60, factory: ["STILL ON AFTER THE JOB", "IDLE TIME IS BILLED"], technical: [`auto-termination: ${fmtMin(ap.opts.idleAfterSec)}`, "idle time is billed"] }] : [{ id: "own", at: [(lay.booth.c0 + lay.booth.c1) / 2, (lay.booth.r0 + lay.booth.r1) / 2, 2.6] as const, dx: -170, dy: -40, factory: ["THE JOB'S OWN CLUSTER", "NO NEIGHBOURS"], technical: ["job cluster", "dedicated to this run"] }]),
    { id: "meter", at: [mc, mr, mh + 1.2], dx: -210, dy: -24, factory: onAll ? ["DBU METER", "RATE MODELLED, HIGHER"] : ["DBU METER", "MODELLED"], technical: onAll ? ["DBUs × rate", "all-purpose rate modelled"] : ["DBUs × rate", "modelled"] },
  ];
  return (
    <>
      <World>{onAll ? <AllBay run={ap} pace={PACE4} /> : <JobBay run={run} pace={PACE4} i={2} />}</World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RunCard
          rows={[
            { run: ap, live: onAll, label: "All-purpose" },
            { run: JOB, live: !onAll, label: "Job cluster" },
          ]}
          x={50}
          y={600}
          w={570}
          axis={HORIZON}
          pace={PACE4}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { prod, users, idle, ap } = useProd();
  const restart = useRestart();
  const schedule = useSchedule();
  const showMe = () => {
    restart({ prod: "all-purpose", users: 0, idle: 30 });
    schedule(() => restart({ prod: "all-purpose", users: 3, idle: 30 }), 9000);
    schedule(() => restart({ prod: "job-cluster", users: 3, idle: 30 }), 19000);
  };
  return (
    <>
      <MiniOverlay label="All-purpose cost (modelled)" value={`index ${ap.index} vs 100`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Production runs on"
          value={prod}
          onChange={(v) => restart({ prod: v === "job-cluster" ? "job-cluster" : "all-purpose", users, idle })}
          options={[
            { value: "all-purpose", label: "All-purpose" },
            { value: "job-cluster", label: "Job cluster" },
          ]}
        />
        <Slider label="Notebook users" value={users} min={0} max={4} onChange={(v) => restart({ prod, users: v, idle })} format={(v) => `${v} ${v === 1 ? "user" : "users"}`} />
        <ControlSegmented<string> label="Auto-termination" value={String(idle)} onChange={(v) => restart({ prod, users, idle: Number(v) })} options={IDLES.map((m) => ({ value: String(m), label: `${m} min` }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { users, ap, onAll, run } = useProd();
  const slow = Math.round((ap.slowdown - 1) * 100);
  const facts: Fact[] = [
    { id: "done", label: "Night finished after", value: fmtMin(run.makespanSec), sub: onAll && slow > 0 ? `${slow}% slower with ${users} ${users === 1 ? "user" : "users"} (modelled)` : `job cluster: ${fmtMin(JOB.makespanSec)}`, better: "lower" },
    { id: "idle", label: "Idle time billed (modelled)", value: onAll ? fmtMin(ap.idleBilledSec) : "0 min", sub: onAll ? "the cluster stays up after the job" : "a job cluster terminates", better: "lower" },
    { id: "cost", label: "Cost index (modelled)", value: run.index, sub: "job cluster, shared = 100", better: "lower" },
    { id: "attr", label: "usage_metadata.job_id", value: onAll ? "empty" : "set", sub: onAll ? "docs: not set for all-purpose compute" : "the run's cost can be tied to the job" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: onAll ? "● The nightly job starts on the shared cluster: no start-up" : "● A job cluster is hired for the run" },
    { at: 2, line: onAll && users > 0 ? `▲ ${users} notebook ${users === 1 ? "user competes" : "users compete"} for the same cores` : "● No one else is on the cluster" },
    { at: Math.round(run.makespanSec * PACE4), line: onAll ? "● The job ends but the cluster stays up" : "✓ The last task ends: the cluster terminates" },
    { at: onAll ? Math.round((run.makespanSec + 120) * PACE4) : undefined, line: "▲ Idle time is still billed" },
    { at: Math.round((run.makespanSec + TERM_SEC) * PACE4), line: onAll ? "● The idle timer is still counting" : "● Nothing is left running, nothing is billed" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "All-purpose",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "Job starts", at: 0 },
      { id: "ends", label: "Job ends", at: Math.round(JOB.makespanSec * PACE4) },
      { id: "idle", label: "Idle billed", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "power-meter", "workspace-office", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[4],
};
