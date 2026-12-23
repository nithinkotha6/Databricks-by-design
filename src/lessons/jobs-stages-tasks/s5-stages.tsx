"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { plural } from "../ledger-room/artifacts";
import { BOOTH_DESK, waves, ZONES } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { buildJob, LEAD_MS, planNodes, SLOTS, wideChain, type Action, type Job, type Wide } from "./plan";
import { JobFloor, PlanCard, Timeline, useTasksDoneText } from "./parts";
import { useJobs } from "./store";
import { JOB_STATION } from "./world";

/* Step 5 · Mechanism: stage boundaries sit at shuffles; each stage runs one task per partition. The learner picks the plan and the action. */

const ST = JOB_STATION;
const P = 500;
const WIDES: Wide[] = ["none", "groupBy", "join"];
const ACTIONS: Action[] = ["count", "write"];
const JOBS = Object.fromEntries(WIDES.map((w) => [w, Object.fromEntries(ACTIONS.map((a) => [a, buildJob(wideChain(w), a)]))])) as Record<Wide, Record<Action, Job>>;
const LONGEST = Math.max(...WIDES.flatMap((w) => ACTIONS.map((a) => JOBS[w][a].durationMs)));
const T = { cut: P + 400, run: P + LEAD_MS, end: P + LONGEST + 900 } as const;

function useRun() {
  const wide = useJobs((s) => s.wide);
  const act = useJobs((s) => s.act);
  const job = JOBS[wide][act];
  const nodes = planNodes(wideChain(wide), act);
  return { wide, act, job, nodes };
}

const shuffleText = (nodes: ReturnType<typeof planNodes>) => nodes.filter((n) => n.shuffles > 0).map((n) => `${n.kind} ${n.shuffles}`).join(" + ") || "none";

function Scene() {
  const { job, nodes } = useRun();
  const items: PlateItem[] = [
    { id: "hub", at: [ZONES.hub.c0 + 2, ZONES.hub.r0 + 1.5, 1.6], dx: 40, dy: -30, factory: ["SORTING HUB"], technical: ["shuffle", "(Exchange)"] },
    { id: "blueprint", at: [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.3], dx: 40, dy: 30, factory: ["BLUEPRINT #0"], technical: ["Job 0"] },
  ];
  return (
    <>
      <World>
        <JobFloor job={job} p0={P} jobNo={0} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanCard nodes={nodes} status={`${job.stages.length} ${plural(job.stages.length, "stage")}`} showKinds />
      </Screen>
      <Timeline job={job} p0={P} jobNo={0} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { wide, act, job } = useRun();
  const set = useJobs((s) => s.set);
  const done = useTasksDoneText(job, P);
  // Reset wipes the step's slice, so set both choices after it.
  const restart = (next: Partial<{ wide: Wide; act: Action }>) => {
    const keep = { wide, act, ...next };
    player.reset();
    set(keep);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Tasks done" value={done} />
      <ControlsOverlay>
        <ControlSegmented<Wide>
          label="Wide step"
          value={wide}
          onChange={(w) => restart({ wide: w })}
          options={[
            { value: "none", label: "none" },
            { value: "groupBy", label: "groupBy" },
            { value: "join", label: "join" },
          ]}
        />
        <ControlSegmented<Action>
          label="Action"
          value={act}
          onChange={(a) => restart({ act: a })}
          options={[
            { value: "count", label: "count" },
            { value: "write", label: "write" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { job, nodes } = useRun();
  const biggest = Math.max(...job.stages.map((s) => s.tasks));
  const facts: Fact[] = [
    { id: "shuffles", label: "Shuffles", value: job.shuffles, sub: shuffleText(nodes) },
    { id: "stages", label: "Stages", value: job.stages.length, sub: `${job.shuffles} + 1` },
    { id: "tasks", label: "Tasks per stage", value: job.stages.map((s) => s.tasks).join(" · "), sub: `${job.tasks} in all` },
    { id: "waves", label: "Rounds in the biggest stage", value: waves(biggest, SLOTS), sub: `${biggest} tasks ÷ ${SLOTS} slots` },
  ];
  const l = PANELS[5].log;
  const log = useTimedLog("s5", [
    { at: P + 1, line: l[0] },
    { at: T.cut, line: `● Booth cut the plan at ${job.shuffles} ${plural(job.shuffles, "shuffle")}: ${job.stages.length} ${plural(job.stages.length, "stage")}` },
    { at: T.run, line: l[2] },
    { at: P + job.durationMs, line: `✓ Job finished · ${job.tasks} tasks in ${job.stages.length} ${plural(job.stages.length, "stage")}` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Job floor",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "release", label: "Release", at: P },
      { id: "cut", label: "Stages", at: T.cut },
      { id: "run", label: "Tasks", at: T.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["line-segment", "work-order-tag", "sorting-hub", "blueprint-roll", "pallet", "result-tray"]), context: [] },
  realNames: REAL_NAMES[5],
};
