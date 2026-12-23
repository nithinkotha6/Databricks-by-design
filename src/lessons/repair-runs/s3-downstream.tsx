"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { RUN_IF, runDag, statusAt } from "../dispatch-tower";
import { countsAt, FAILED, jobOf, jobResult, K, ms, num, ORIGINAL, OUT_LASTING } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { boardFrame, FramePlates, RunBoard, TaskNumbers, TowerLamp, useRunSec, type FramePlate } from "./parts";
import { useRepair, type RunIfPick } from "./store";
import { TOWER_PLACE, TOWER_VIEW } from "./world";

/* Step 3 · Downstream effects — task 6 fails or succeeds; task 10's Run if decides whether it is Upstream failed, Excluded, or runs. */

const ST = TOWER_VIEW;
const PLACE = TOWER_PLACE;
const T0 = 600;
const END = ms(T0, ORIGINAL.endSec) + 1500;

const TASK6: Array<{ value: "fails" | "succeeds"; label: string }> = [
  { value: "fails", label: "Fails" },
  { value: "succeeds", label: "Succeeds" },
];
const RUN_IFS: Array<{ value: RunIfPick; label: string }> = [
  { value: "ALL_SUCCESS", label: "All ok" },
  { value: "ALL_DONE", label: "All done" },
  { value: "AT_LEAST_ONE_FAILED", label: "1+ failed" },
];

function useScenario() {
  const task6 = useRepair((s) => s.task6);
  const runIf = useRepair((s) => s.runIf);
  const job = jobOf({ notifyRunIf: runIf });
  const run = runDag(job, task6 === "fails" ? OUT_LASTING : {});
  const sec = useRunSec(run, T0);
  return { task6, runIf, job, run, sec };
}

function Scene() {
  const { job, run, sec, runIf } = useScenario();
  const s8 = statusAt(run, "refresh_views", sec);
  const s10 = statusAt(run, "notify", sec);
  const items: FramePlate[] = [];
  if (s8 === "upstream_failed") items.push({ id: "n8", at: boardFrame(ST, PLACE, job, "refresh_views"), dx: -250, dy: -84, factory: ["TASK 8: UPSTREAM FAILED", "IT NEVER STARTS"], technical: ["refresh_views", "Upstream failed: never ran"] });
  if (s10 === "upstream_failed") items.push({ id: "n10", at: boardFrame(ST, PLACE, job, "notify"), dx: -170, dy: -84, factory: ["TASK 10: UPSTREAM FAILED"], technical: ["notify", "run if All succeeded: not met"] });
  if (s10 === "excluded") items.push({ id: "n10", at: boardFrame(ST, PLACE, job, "notify"), dx: -170, dy: -84, ring: "var(--skipped-text)", factory: ["TASK 10: EXCLUDED", "NOTHING FAILED: SKIPPED"], technical: ["notify: Excluded", "run if At least one failed: not met"] });
  if (s10 === "succeeded" && runIf !== "ALL_SUCCESS") items.push({ id: "n10", at: boardFrame(ST, PLACE, job, "notify"), dx: -170, dy: -84, ring: "var(--success-text)", factory: [`TASK 10 RAN:`, `RUN IF ${RUN_IF[runIf].label.toUpperCase()}`], technical: ["notify: Succeeded", `run if ${runIf}`] });
  return (
    <>
      <World>
        <TowerLamp state={sec < 0 ? "idle" : sec >= run.endSec ? (jobResult(run, job) === "Failed" ? "failed" : "repaired") : "running"} />
        <RunBoard job={job} run={run} sec={sec} place={PLACE} />
      </World>
      <TaskNumbers station={ST} job={job} place={PLACE} />
      <FramePlates items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { task6, runIf, run, job, sec } = useScenario();
  const set = useRepair((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    // reset() restores the step's defaults, so carry the other choices over
    const cur = useRepair.getState();
    player.reset();
    set({ task6: cur.task6, runIf: cur.runIf, ...patch });
    player.play();
  };
  const done = sec >= run.endSec;
  return (
    <>
      <MiniOverlay label="Run result" value={done ? jobResult(run, job) : "—"} />
      <ControlsOverlay>
        <ControlSegmented<"fails" | "succeeds"> label="What-if · Task 6" value={task6} onChange={(v) => restart({ task6: v })} options={TASK6} />
        <ControlSegmented<RunIfPick> label="Task 10 · Run if" value={runIf} onChange={(v) => restart({ runIf: v })} options={RUN_IFS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { task6, runIf, job, run, sec } = useScenario();
  const counts = countsAt(run, sec);
  const done = sec >= run.endSec;
  const s10 = run.tasks.notify.status;
  const facts: Fact[] = [
    { id: "up", label: "Upstream failed", value: counts.upstream, unit: counts.upstream === 1 ? "task" : "tasks", sub: counts.upstream ? "never ran: a dependency failed" : "none", better: "lower" },
    { id: "ex", label: "Excluded", value: counts.excluded, unit: counts.excluded === 1 ? "task" : "tasks", sub: counts.excluded ? "skipped: its Run if was not met" : "none" },
    { id: "ran", label: "Ran and succeeded", value: counts.succeeded, unit: "tasks", sub: task6 === "fails" ? "tasks 7 and 9 do not depend on 6" : "every task ran", live: !done, better: "higher" },
    { id: "result", label: "Run result", value: done ? jobResult(run, job) : "—", sub: done ? (jobResult(run, job) === "Succeeded with failures" ? "last task succeeded: counts as a success" : "from the last tasks in the graph") : "running", live: !done },
  ];
  const rows: Array<{ at: number | undefined; line: string }> = [
    { at: ms(T0, run.tasks[FAILED].endSec), line: task6 === "fails" ? `✕ Task ${num(FAILED)} fails after its retries` : `✓ Task ${num(FAILED)} succeeds` },
    { at: task6 === "fails" ? ms(T0, run.tasks.refresh_views.endSec) : undefined, line: "⦸ Task 8 is Upstream failed: it never ran" },
    { at: task6 === "fails" ? ms(T0, run.tasks.publish_extract.endSec) : undefined, line: "● Tasks 7 and 9 do not depend on task 6: they ran" },
    { at: ms(T0, run.tasks.notify.endSec), line: s10 === "upstream_failed" ? "⦸ Task 10: Upstream failed (Run if All succeeded)" : s10 === "excluded" ? "⦸ Task 10: Excluded (nothing failed)" : `✓ Task 10 runs (Run if ${RUN_IF[runIf].label})` },
    { at: ms(T0, run.endSec), line: `▲ The run ends: ${jobResult(run, job)}` },
  ];
  const log = useTimedLog("s3", rows);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Downstream",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Night starts", at: T0 },
      { id: "six", label: "Task 6 runs", at: T0 + 990 * K },
      { id: "end", label: "Run ends", at: ms(T0, ORIGINAL.endSec) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "dependency-arrow", "dispatch-board", "run-timeline"]), context: [] },
  realNames: REAL_NAMES[3],
};
