"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { plural } from "../ledger-room/artifacts";
import { BOOTH_DESK, ZONES } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { BASE_CHAIN, buildJob, LEAD_MS, planNodes, SLOTS, type Action } from "./plan";
import { JobBlueprint, JobFloor, PlanCard, Timeline, useTasksDoneText } from "./parts";
import { useJobs } from "./store";
import { JOB_STATION } from "./world";

/* Step 3 · Mechanism: an action releases the blueprint as a job; count and write are two jobs on the same plan. */

const ST = JOB_STATION;
/** The release is a gate: playback holds here until the learner presses an action. */
const P = 900;
const JOBS: Record<Action, ReturnType<typeof buildJob>> = { count: buildJob(BASE_CHAIN, "count"), write: buildJob(BASE_CHAIN, "write") };
const LONGEST = Math.max(...Object.values(JOBS).map((j) => j.durationMs));
const T = { gate: P, cut: P + 400, run: P + LEAD_MS, end: P + LONGEST + 800 } as const;
const NODES_BY_ACTION = { count: planNodes(BASE_CHAIN, "count"), write: planNodes(BASE_CHAIN, "write") };

function useRun() {
  const jobs = useJobs((s) => s.jobs);
  const action = jobs.length ? jobs[jobs.length - 1] : null;
  const released = usePassed([P + 1]) > 0 && action !== null;
  return { jobs, action, job: action ? JOBS[action] : null, jobNo: jobs.length - 1, released };
}

function Scene() {
  const { action, job, jobNo, released } = useRun();
  const nodes = action ? NODES_BY_ACTION[action] : planNodes(BASE_CHAIN);
  const items: PlateItem[] = [
    { id: "hub", at: [ZONES.hub.c0 + 2, ZONES.hub.r0 + 1.5, 1.6], dx: 40, dy: -30, factory: ["SORTING HUB"], technical: ["shuffle", "(Exchange)"] },
    ...(released && job
      ? [{ id: "blueprint", at: [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.3] as const, dx: 40, dy: 30, factory: [`BLUEPRINT #${jobNo}`], technical: [`Job ${jobNo}`, action === "count" ? ".count()" : ".write"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>{job ? <JobFloor job={job} p0={P} jobNo={jobNo} /> : <JobBlueprint p0={Infinity} />}</World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanCard nodes={nodes} status={released ? `released as job ${jobNo}` : "ready: pick an action"} />
      </Screen>
      {job && <Timeline job={job} p0={P} jobNo={jobNo} />}
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { job } = useRun();
  const set = useJobs((s) => s.set);
  const schedule = useSchedule();
  const done = useTasksDoneText(job, P);
  // Reset wipes the step's slice, so keep the history, then set the new action and release the gate.
  const run = (a: Action) => {
    const prev = useJobs.getState().jobs;
    player.reset();
    set({ jobs: [...prev, a] });
    player.release("release");
  };
  const showMe = () => {
    run("count");
    schedule(() => run("write"), P + JOBS.count.durationMs + 1400);
  };
  return (
    <>
      <MiniOverlay label="Tasks done" value={done} />
      <ControlsOverlay>
        <ControlButton onClick={() => run("count")}>.count()</ControlButton>
        <ControlButton onClick={() => run("write")}>.write</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { jobs, action, job, jobNo } = useRun();
  const { waiting } = useGate("release");
  const facts: Fact[] = [
    { id: "jobs", label: "Jobs run", value: jobs.length, sub: action ? `last: ${action === "count" ? ".count()" : ".write"}` : "none yet", live: waiting },
    { id: "stages", label: "Stages in this job", value: job ? job.stages.length : "—", sub: job ? `${job.shuffles} ${plural(job.shuffles, "shuffle")} + 1` : "press an action" },
    { id: "tasks", label: "Tasks in this job", value: job ? job.tasks : "—", sub: job ? job.stages.map((s) => s.tasks).join(" + ") : "one per partition" },
    { id: "slots", label: "Task slots", value: SLOTS, sub: "4 workers × 8 cores" },
  ];
  const l = PANELS[3].log;
  const log = useTimedLog("s3", [
    { at: 1, line: l[0] },
    { at: job ? P + 1 : undefined, line: l[1] },
    { at: job ? T.cut : undefined, line: l[2] },
    { at: job ? T.run : undefined, line: l[3] },
    { at: job ? P + job.durationMs : undefined, line: `✓ Job ${jobNo} finished · ${job?.tasks} ${plural(job?.tasks ?? 0, "task")} in ${job?.stages.length} ${plural(job?.stages.length ?? 0, "stage")}` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Job floor",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Blueprint", at: 0 },
      { id: "release", label: "Release", at: T.gate, gate: "release" },
      { id: "cut", label: "Stages", at: T.cut },
      { id: "run", label: "Tasks", at: T.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["blueprint-roll", "line-segment", "work-order-tag", "sorting-hub", "result-tray", "pallet"]), context: [] },
  realNames: REAL_NAMES[3],
};
