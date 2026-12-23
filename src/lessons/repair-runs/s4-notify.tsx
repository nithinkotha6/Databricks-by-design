"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { NOTIFY_TARGETS, usePassedEach } from "../dispatch-tower";
import { JOB, jobResult, ms, ORIGINAL, ringsOf, stallsFor, type NotifyLevel, type NotifyOn } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Alerts, RunBoard, TaskNumbers, TowerLamp, useRunSec } from "./parts";
import { useRepair } from "./store";
import { ALERT_BELL, stallAt, WIDE_PLACE, WIDE_VIEW } from "./world";

/* Step 4 · Notifications — the bell rings when an event fires and only the targets wired to that event are told; a job-level failure waits for the end, a task-level one fires on every failed attempt. */

const ST = WIDE_VIEW;
const T0 = 600;
const RING_MS = 1600;
const END = ms(T0, ORIGINAL.endSec) + RING_MS + 600;

const LEVELS: Array<{ value: NotifyLevel; label: string }> = [
  { value: "job", label: "Job" },
  { value: "task", label: "Task" },
];
const EVENTS: Array<{ value: NotifyOn; label: string }> = [
  { value: "failure", label: "Failure" },
  { value: "success", label: "Success" },
];

function useScenario() {
  const level = useRepair((s) => s.level);
  const on = useRepair((s) => s.on);
  const rings = ringsOf(level, on).map((sec) => ms(T0, sec));
  const times = rings.flatMap((t) => [t, t + RING_MS]);
  const passed = usePassedEach(times);
  const sec = useRunSec(ORIGINAL, T0);
  const count = rings.filter((_, i) => passed[2 * i]).length;
  const ringing = rings.some((_, i) => passed[2 * i] && !passed[2 * i + 1]);
  const stalls = stallsFor(on);
  return { level, on, rings, count, ringing, stalls, notified: count > 0 ? stalls : [], sec };
}

function Scene() {
  const { level, on, rings, count, ringing, notified, sec } = useScenario();
  const done = sec >= ORIGINAL.endSec;
  const items: PlateItem[] = [];
  const bellAt = [ALERT_BELL[0], ALERT_BELL[1], 3.4] as const;
  if (count > 0) items.push({ id: "bell", at: bellAt, dx: 40, dy: 18, ring: "var(--warning-text)", factory: [`ALERT ${count} OF ${rings.length}`, level === "job" ? "AT THE END OF THE RUN" : "AFTER A FAILED ATTEMPT"], technical: [`event: ${on === "failure" ? "on_failure" : "on_success"}`, level === "job" ? "job-level notification" : "task-level notification"] });
  if (rings.length === 0 && done) items.push({ id: "none", at: bellAt, dx: 40, dy: 18, factory: ["NOTHING FIRES:", on === "success" ? "THE RUN FAILED" : "NO FAILURE"], technical: [`no ${on === "failure" ? "on_failure" : "on_success"} event`, "the bell stays silent"] });
  if (notified.includes(3)) {
    const [c, r] = stallAt(3);
    items.push({ id: "hook", at: [c, r + 0.4, 1.4], dx: -60, dy: 62, factory: ["WEBHOOK GETS A POST"], technical: ["event_type: jobs.on_" + on, "workspace_id, run, job"] });
  }
  return (
    <>
      <World>
        <TowerLamp state={sec < 0 ? "idle" : done ? "failed" : "running"} />
        <RunBoard job={JOB} run={ORIGINAL} sec={sec} under="strip" place={WIDE_PLACE} />
        <Alerts ringing={ringing} notified={notified} />
      </World>
      <TaskNumbers station={ST} job={JOB} place={WIDE_PLACE} />
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { level, on, count, ringing } = useScenario();
  const set = useRepair((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    // reset() restores the step's defaults, so carry the other choices over
    const cur = useRepair.getState();
    player.reset();
    set({ level: cur.level, on: cur.on, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Bell" value={ringing ? "ringing" : count > 0 ? "rang" : "silent"} />
      <ControlsOverlay>
        <ControlSegmented<NotifyLevel> label="What-if · Notify at" value={level} onChange={(v) => restart({ level: v })} options={LEVELS} />
        <ControlSegmented<NotifyOn> label="What-if · Event" value={on} onChange={(v) => restart({ on: v })} options={EVENTS} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { level, on, rings, count, stalls, sec } = useScenario();
  const done = sec >= ORIGINAL.endSec;
  const told = count > 0 ? stalls.map((i) => NOTIFY_TARGETS[i].label).join(", ") : "none yet";
  const facts: Fact[] = [
    { id: "event", label: "Event", value: on === "failure" ? "on_failure" : "on_success", sub: `${level}-level notification` },
    { id: "rings", label: "Bell rings", value: count, unit: "of " + rings.length, sub: level === "task" && on === "failure" ? "one per failed attempt" : "once, at the end of the run", live: !done },
    { id: "told", label: "Targets told", value: count > 0 ? stalls.length : 0, unit: "of 4", sub: told },
    { id: "result", label: "Run result", value: done ? jobResult(ORIGINAL, JOB) : "—", sub: "the run did not succeed", live: !done },
  ];
  const rows: Array<{ at: number | undefined; line: string }> = [
    { at: T0, line: "● The run starts: no event has fired" },
    ...rings.map((t, i) => ({ at: t, line: `▲ Event ${on === "failure" ? "on_failure" : "on_success"} fires (${i + 1} of ${rings.length}): the bell rings` })),
    { at: rings.length ? rings[0] + 200 : undefined, line: `● Told: ${stalls.map((i) => NOTIFY_TARGETS[i].label).join(", ")}` },
    { at: rings.length === 0 ? ms(T0, ORIGINAL.endSec) : undefined, line: "● Nothing fired: the bell stays silent" },
  ];
  const log = useTimedLog("s4", rows);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Bell",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Night starts", at: T0 },
      { id: "end", label: "Run ends", at: ms(T0, ORIGINAL.endSec) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["alarm-bell", "dispatch-board", "run-strip", "dispatch-tower"]), context: [] },
  realNames: REAL_NAMES[4],
};
