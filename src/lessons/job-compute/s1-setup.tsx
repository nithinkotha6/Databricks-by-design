"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { AllPurposeBay, JobClusterBay, ServerlessBay, STATIONS, bayOf, type ComputeKind } from "../dispatch-tower";
import { COMPUTE, COMPUTE_ORDER, KIND_LABEL, KIND_REAL, PACE, TASKS, durationOf, fmtMin, runOf } from "./model";
import { AllBay, JobBay, LiveBoard, RunCard, SrvBay } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { useJc } from "./store";

/* Step 1 · Setup: every task needs a crew. Pick a staffing model and run the night; the tickets of the job light up as the crew works through them. */

const ST = STATIONS.crews;
const HORIZON = 1500;
const T = { work: 1300, end: durationOf(HORIZON) } as const;
const BOARD = { c: 36, r: 15.5, h: 0.9, dx: -90, dy: 0, width: 360 } as const;

function useCrew() {
  const crew = useJc((s) => s.crew);
  return { crew, run: runOf({ kind: crew }) };
}

function Scene() {
  const { crew, run } = useCrew();
  const bay = (k: ComputeKind) => bayOf(COMPUTE_ORDER.indexOf(k));
  const f = bay(crew);
  const items: PlateItem[] = [
    { id: "tasks", at: [BOARD.c, BOARD.r, 1.2], dx: -520, dy: -20, factory: ["FIVE TASKS", "EACH NEEDS A CREW"], technical: ["Lakeflow job · 5 tasks", "4 notebook · 1 Python wheel"] },
    { id: "crew", at: [(f.c0 + f.c1) / 2, f.r0 + 1.4, 2.4], dx: 24, dy: -52, ring: "var(--focus-ring)", factory: [`${COMPUTE[crew].label.toUpperCase()}`], technical: [KIND_REAL[crew]] },
  ];
  return (
    <>
      <World>
        {crew === "job-cluster" ? <JobBay run={run} /> : <JobClusterBay i={0} phase="off" boot={0} />}
        {crew === "serverless" ? <SrvBay run={run} /> : <ServerlessBay i={1} phase="idle" assign={0} />}
        {crew === "all-purpose" ? <AllBay run={run} /> : <AllPurposeBay i={2} />}
        <LiveBoard run={run} {...BOARD} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RunCard rows={[{ run, live: true }]} x={50} y={640} w={570} axis={HORIZON} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { crew } = useCrew();
  const set = useJc((s) => s.set);
  const schedule = useSchedule();
  const restart = (kind: ComputeKind = crew) => {
    player.reset();
    set({ crew: kind });
    player.play();
  };
  const showMe = () => {
    restart("job-cluster");
    schedule(() => restart("serverless"), 4200);
    schedule(() => restart("all-purpose"), 8400);
  };
  return (
    <>
      <MiniOverlay label="Crew for the night" value={KIND_LABEL[crew]} />
      <ControlsOverlay>
        <ControlSegmented<ComputeKind>
          label="Staff the night with"
          value={crew}
          onChange={(v) => restart(v)}
          options={COMPUTE_ORDER.map((k) => ({ value: k, label: k === "job-cluster" ? "Job" : k === "serverless" ? "Serverless" : "All-purpose" }))}
        />
        <ControlButton onClick={() => restart()}>Run the night</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { crew, run } = useCrew();
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks that need job compute", value: TASKS.length, sub: "notebook and wheel tasks" },
    { id: "crew", label: "Crew chosen", value: KIND_LABEL[crew], sub: KIND_REAL[crew] },
    { id: "wait", label: "Start-up wait (modelled)", value: fmtMin(run.startupSec), sub: "before the first task can start", better: "lower" },
    { id: "cost", label: "Cost index (modelled)", value: run.index, sub: "job cluster, shared = 100", better: "lower" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: `● The night starts: ${TASKS.length} tasks wait for a crew` },
    { at: 2, line: `● Crew chosen: ${KIND_REAL[crew]}` },
    { at: Math.round(run.startupSec * PACE), line: `● The crew is ready after ${fmtMin(run.startupSec)} (modelled)` },
    { at: Math.round(run.makespanSec * PACE), line: "✓ All five tasks have run" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Crews",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "hire", label: "Crew", at: 0 },
      { id: "work", label: "Tasks run", at: T.work },
      { id: "done", label: "Night done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["cluster-hall", "dispatch-board", "power-meter", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[1],
};
