"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard, taskOf, topoOrder } from "../dispatch-tower";
import { GRAPH_RUN, NIGHT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { startRun, useRunSec } from "./run";
import { aboveBoard, belowBoard, DAG, FramePlates, mmss, Scaled, ST, ticketAt } from "./scene";
import { useJobs } from "./store";

/* Step 3 · Mechanism: build contoso-nightly one task at a time (each card arrives with its arrows), then run it. Durations are MODELLED. */

const T = { end: 1800, build: 800 } as const;
const ORDER = topoOrder(NIGHT);
const N = ORDER.length;
const edgesOf = (added: number): number => NIGHT.tasks.filter((t) => ORDER.indexOf(t.key) < added).reduce((n, t) => n + t.dependsOn.filter((d) => ORDER.indexOf(d.task) < added).length, 0);

const add = (): void => {
  const s = useJobs.getState();
  s.set({ added: Math.min(N, s.added + 1), started: false });
};
const run = (): void => {
  const s = useJobs.getState();
  if (s.added < N) return;
  s.set({ started: true });
  startRun(GRAPH_RUN.endSec);
};

function Scene() {
  const added = useJobs((s) => s.added);
  const started = useJobs((s) => s.started);
  const t = useRunSec(4);
  const plates = [
    ...(added >= 2 ? [{ id: "par", at: ticketAt(ST, NIGHT, "extract_api"), dx: -30, dy: belowBoard(NIGHT, "extract_api"), factory: ["NO ARROW BETWEEN THEM", "SO THEY RUN SIDE BY SIDE"], technical: ["no depends_on between them", "both start with the run"] }] : []),
    ...(added >= N ? [{ id: "ri", at: ticketAt(ST, NIGHT, "notify"), dx: -170, dy: aboveBoard(NIGHT, "notify"), factory: ["RUN IF: NONE FAILED", "RUNS AFTER EITHER BRANCH"], technical: ["run_if NONE_FAILED", "no dependency failed, one ran"] }] : []),
  ];
  return (
    <>
      <World>
        <Scaled>
          <DagBoard {...DAG} job={NIGHT} built={added / N} at={started ? { run: GRAPH_RUN, t } : undefined} />
        </Scaled>
      </World>
      <FramePlates items={plates} />
    </>
  );
}

function Overlays() {
  const added = useJobs((s) => s.added);
  const started = useJobs((s) => s.started);
  const t = useRunSec(4);
  const schedule = useSchedule();
  const showMe = () => {
    const from = useJobs.getState().added;
    for (let k = from; k < N; k++) schedule(add, (k - from + 1) * 550);
    schedule(run, (N - from + 2) * 550);
  };
  return (
    <>
      <MiniOverlay label={started ? "Run clock · modelled" : "Tasks on the board"} value={started ? mmss(Math.min(t, GRAPH_RUN.endSec)) : `${added} of ${N}`} />
      <ControlsOverlay>
        <ControlButton disabled={added >= N} onClick={add}>
          {added >= N ? "Every task is on the board" : "Add next task"}
        </ControlButton>
        <ControlButton disabled={added < N} onClick={run} title={added < N ? "Add every task first" : undefined}>
          {started ? "Run it again" : "Run the job"}
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const added = useJobs((s) => s.added);
  const started = useJobs((s) => s.started);
  const t = useRunSec(4);
  const last = added ? taskOf(NIGHT, ORDER[added - 1]) : null;
  const together = ORDER.filter((k) => GRAPH_RUN.tasks[k].startSec === 0).length;
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks added", value: `${added}/${N}`, sub: last ? `last: ${last.key}` : "press Add next task", live: added > 0 && added < N },
    { id: "arrows", label: "Dependency arrows", value: edgesOf(added), sub: "each one is a depends_on" },
    { id: "together", label: "Start with the run", value: added >= N ? `${together} tasks` : "needs every task", sub: "no dependencies: in parallel" },
    { id: "run", label: "Run · modelled", value: started ? (t >= GRAPH_RUN.endSec ? mmss(GRAPH_RUN.endSec) : "Running") : "Not started", sub: "the clock is modelled", live: started && t < GRAPH_RUN.endSec },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● An empty board" },
    { at: T.build, line: added === 0 ? "● Press Add next task" : `● ${added} of ${N} tasks on the board${last ? `: ${last.key}` : ""}` },
    ...(started ? [{ at: T.build + 1, line: "● Run started: tasks with no dependencies start together" }] : []),
    ...(started && t >= GRAPH_RUN.endSec ? [{ at: T.build + 2, line: "✓ Every task ran in dependency order" }] : []),
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "The DAG",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The board", at: 0 },
      { id: "build", label: "Build it", at: T.build },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-board", "dispatch-ticket", "dependency-arrow", "run-strip"]), context: [] },
  realNames: REAL_NAMES[3],
};
