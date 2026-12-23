"use client";

import { World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import type { RunResult } from "../dispatch-tower";
import { usePassedEach } from "../dispatch-tower";
import { FAILED, JOB, ORIGINAL, PLAN } from "./model";
import { boardFrame, FramePlates, RunBoard, TaskNumbers, TowerLamp, useRunSec, type FramePlate } from "./parts";
import { TOWER_PLACE } from "./world";

/*
 * The repair scene shared by step 5 (Predict) and step 6: the failed night on the board, then the repair run on the same board. Before `start` the board shows the first
 * run (task 6 failed, 8 and 10 never started); from `planAt` the repair plan is lit (the rerun path, the wrench on task 6, a "kept" lock on the other seven); from `start`
 * the repair run plays: only the rerun tasks run, the kept ones carry their old result. The gantt switches from the first run to the repair run.
 */

export function useRepairView(repairRun: RunResult, start: number, planAt: number) {
  const sec = useRunSec(repairRun, start);
  const [planned] = usePassedEach([planAt]);
  const started = sec >= 0;
  const done = sec >= repairRun.endSec;
  return { sec, planned, started, done };
}

export function RepairScene({ station, repairRun, start, planAt }: { station: Station; repairRun: RunResult; start: number; planAt: number }) {
  const place = TOWER_PLACE;
  const { sec, planned, started, done } = useRepairView(repairRun, start, planAt);
  const run = started ? repairRun : ORIGINAL;
  const shownSec = started ? sec : ORIGINAL.endSec;
  const lamp = done ? (repairRun.status === "succeeded" ? "repaired" : "failed") : started ? "running" : "failed";
  const items: FramePlate[] = [];
  if (planned && !(done && repairRun.status === "failed")) {
    items.push({
      id: "plan",
      at: boardFrame(station, place, JOB, FAILED),
      dx: -40,
      dy: -58,
      ring: "var(--info-text)",
      factory: ["REPAIR: TASKS 6, 8 AND 10", "THE OTHER SEVEN ARE KEPT"],
      technical: ["POST /api/2.2/jobs/runs/repair", "rerun_tasks: [gold_revenue]", "rerun_dependent_tasks: true", "docs shape, placeholder values"],
    });
  }
  if (planned) items.push({ id: "kept", at: boardFrame(station, place, JOB, "ingest_orders"), dx: -30, dy: -58, ring: "var(--success-text)", factory: ["KEPT: NOT RUN AGAIN"], technical: ["succeeded in the first run", "output kept"] });
  if (done && repairRun.status === "succeeded") items.push({ id: "ok", at: boardFrame(station, place, JOB, "notify"), dx: -150, dy: -58, ring: "var(--success-text)", factory: ["ALL GREEN:", "THE RUN SUCCEEDED"], technical: ["repair run: Succeeded", "job result: Succeeded"] });
  if (done && repairRun.status === "failed") items.push({ id: "again", at: boardFrame(station, place, JOB, FAILED), dx: -40, dy: -58, ring: "var(--danger-text)", factory: ["FAILED AGAIN:", "THE CAUSE IS STILL THERE"], technical: ["repair run: Failed", "fix the cause, then repair again"] });
  return (
    <>
      <World>
        <TowerLamp state={lamp} />
        <RunBoard job={JOB} run={run} sec={shownSec} repair={planned ? PLAN : undefined} place={place} ganttTitle={started ? "run timeline · repair run" : "run timeline · first run"} />
      </World>
      <TaskNumbers station={station} job={JOB} place={place} />
      <FramePlates items={items} />
    </>
  );
}
