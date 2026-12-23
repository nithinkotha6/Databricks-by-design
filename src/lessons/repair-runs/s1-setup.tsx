"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../dispatch-tower";
import { countsAt, FAILED, JOB, mmss, ms, num, ORIGINAL } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Alerts, boardFrame, FramePlates, RunBoard, TaskNumbers, TowerLamp, useRunSec, type FramePlate } from "./parts";
import { ALERT_BELL, WIDE_PLACE, WIDE_VIEW } from "./world";

/* Step 1 · Setup — failure is normal: one night of ten job tasks, task 6 fails for good, the tasks that need it never start, the bell rings. */

const ST = WIDE_VIEW;
const T0 = 600;
const FAIL_AT = ms(T0, ORIGINAL.tasks[FAILED].endSec);
const END_AT = ms(T0, ORIGINAL.endSec);
const DURATION = END_AT + 2200;

function useStory() {
  const sec = useRunSec(ORIGINAL, T0);
  const [rang] = usePassedEach([END_AT]);
  return { sec, rang, counts: countsAt(ORIGINAL, sec) };
}

function Scene() {
  const { sec, rang, counts } = useStory();
  const failed = counts.failed > 0;
  const board: FramePlate[] = [];
  if (failed) board.push({ id: "six", at: boardFrame(ST, WIDE_PLACE, JOB, FAILED), dx: -150, dy: -58, ring: "var(--danger-text)", factory: ["TASK 6 FAILED", "AFTER ITS RETRIES"], technical: ["gold_revenue: Failed", "retries used up"] });
  if (counts.upstream > 0) board.push({ id: "views", at: boardFrame(ST, WIDE_PLACE, JOB, "refresh_views"), dx: -10, dy: -58, factory: ["NEVER STARTED:", "UPSTREAM FAILED"], technical: ["refresh_views", "Upstream failed: it never ran"] });
  const world: PlateItem[] = rang ? [{ id: "bell", at: [ALERT_BELL[0], ALERT_BELL[1], 3.4], dx: 40, dy: 18, ring: "var(--warning-text)", factory: ["ALERT SENT"], technical: ["on_failure fired", "run result: Failed"] }] : [];
  return (
    <>
      <World>
        <TowerLamp state={rang ? "failed" : sec >= 0 ? "running" : "idle"} />
        <RunBoard job={JOB} run={ORIGINAL} sec={sec} under="strip" place={WIDE_PLACE} />
        <Alerts ringing={rang} notified={rang ? [0, 1, 2, 3] : []} />
      </World>
      <TaskNumbers station={ST} job={JOB} place={WIDE_PLACE} />
      <FramePlates items={board} />
      <AnchoredPlates station={ST} items={world} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { rang, counts } = useStory();
  return (
    <>
      <MiniOverlay label="Run" value={rang ? "Failed" : counts.running > 0 || counts.succeeded > 0 ? "running" : "starting"} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Replay the night</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { rang, counts } = useStory();
  const facts: Fact[] = [
    { id: "tasks", label: "Job tasks", value: JOB.tasks.length, unit: "tasks", sub: "one Lakeflow job (illustrative)" },
    { id: "ok", label: "Succeeded", value: counts.succeeded, unit: "tasks", sub: "so far", live: !rang, better: "higher" },
    { id: "failed", label: "Failed", value: counts.failed, unit: counts.failed === 1 ? "task" : "tasks", sub: counts.failed ? `task ${num(FAILED)}: ${FAILED}` : "none yet", better: "lower" },
    { id: "never", label: "Never started", value: counts.upstream, unit: "tasks", sub: counts.upstream ? "upstream failed: 8 and 10" : "none yet", better: "lower" },
  ];
  const log = useTimedLog("s1", [
    { at: T0, line: "● The night starts: ten job tasks" },
    { at: ms(T0, ORIGINAL.tasks[FAILED].startSec), line: `● Task ${num(FAILED)} starts: it builds contoso.gold.revenue` },
    { at: FAIL_AT, line: `✕ Task ${num(FAILED)} fails (${mmss(ORIGINAL.tasks[FAILED].endSec)} into the run, modelled)` },
    { at: ms(T0, ORIGINAL.tasks.refresh_views.endSec), line: "⦸ Task 8 never starts: upstream failed" },
    { at: END_AT, line: "▲ The run ends Failed and the alert goes out" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Tower",
  script: {
    duration: DURATION,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Night starts", at: T0 },
      { id: "fail", label: "Task 6 fails", at: FAIL_AT },
      { id: "alert", label: "Alert", at: END_AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-board", "dispatch-ticket", "alarm-bell", "run-strip"]), context: [] },
  realNames: REAL_NAMES[1],
};
