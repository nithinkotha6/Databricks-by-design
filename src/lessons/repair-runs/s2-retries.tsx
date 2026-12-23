"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { runDag, statusAt, statusLabel } from "../dispatch-tower";
import { FAILED, jobOf, K, mmss, ms, num, outcomeOf, RETRY_GAP_SEC, type Failure } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { boardFrame, FramePlates, ganttFrame, RunBoard, TaskNumbers, TowerLamp, useRunSec, type FramePlate } from "./parts";
import { useRepair, type Retries } from "./store";
import { TOWER_PLACE, TOWER_VIEW } from "./world";

/* Step 2 · Task retries and timeouts — a blip, a lasting failure or a hang on task 6; the retry limit and the minimum interval decide what the timeline shows. */

const ST = TOWER_VIEW;
const PLACE = TOWER_PLACE;
const T0 = 600;
const HANG_TIMEOUT_SEC = 300;

const FAILURES: Array<{ value: Failure; label: string }> = [
  { value: "blip", label: "Blip" },
  { value: "lasting", label: "Lasting" },
  { value: "hangs", label: "Hangs" },
];
const RETRIES: Array<{ value: Retries; label: string }> = [
  { value: "0", label: "0" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
];

const FAILURE_LIST: Failure[] = ["blip", "lasting", "hangs"];
/** The longest run over every choice: the step's duration. */
const END = Math.max(
  ...FAILURE_LIST.flatMap((f) =>
    ([0, 1, 2] as const).flatMap((n) =>
      [false, true].map((rot) => runDag(jobOf({ retries: n, retryOnTimeout: rot, timeoutSec: f === "hangs" ? HANG_TIMEOUT_SEC : undefined }), outcomeOf(f)).endSec),
    ),
  ),
);

function useScenario() {
  const failure = useRepair((s) => s.failure);
  const retries = Number(useRepair((s) => s.retries));
  const rot = useRepair((s) => s.retryOnTimeout) === "on";
  const job = jobOf({ retries, retryOnTimeout: rot, timeoutSec: failure === "hangs" ? HANG_TIMEOUT_SEC : undefined });
  const run = runDag(job, outcomeOf(failure));
  const sec = useRunSec(run, T0);
  return { failure, retries, rot, job, run, sec };
}

function Scene() {
  const { job, run, sec } = useScenario();
  const t6 = run.tasks[FAILED];
  const status = statusAt(run, FAILED, sec);
  const items: FramePlate[] = [];
  const first = t6.attempts[0];
  const second = t6.attempts[1];
  if (second && sec >= first.endSec && sec < second.startSec + 1) {
    const mid = (first.endSec + second.startSec) / 2;
    items.push({ id: "wait", at: ganttFrame(ST, PLACE, run, FAILED, mid), dx: 6, dy: -44, factory: ["WAITING: AT LEAST", `${RETRY_GAP_SEC / 60} MIN BETWEEN STARTS`], technical: ["min_retry_interval_millis", `${RETRY_GAP_SEC * 1000}`] });
  }
  if (status === "timed_out") items.push({ id: "timeout", at: ganttFrame(ST, PLACE, run, FAILED, t6.endSec), dx: -150, dy: -44, ring: "var(--danger-text)", factory: ["TIMED OUT: THE", `ATTEMPT RAN ${mmss(HANG_TIMEOUT_SEC)}`], technical: ["Timed out", `timeout_seconds ${HANG_TIMEOUT_SEC}`] });
  if (status === "succeeded" && t6.attempts.length > 1) items.push({ id: "ok", at: boardFrame(ST, PLACE, job, FAILED), dx: -40, dy: -84, ring: "var(--success-text)", factory: [`RECOVERED ON ATTEMPT ${t6.attempts.length}`], technical: [`attempt ${t6.attempts.length}: Succeeded`, "the retry worked"] });
  if (status === "failed") items.push({ id: "out", at: boardFrame(ST, PLACE, job, FAILED), dx: -40, dy: -84, ring: "var(--danger-text)", factory: [t6.attempts.length > 1 ? "RETRIES USED UP" : "NO RETRIES LEFT", "THE TASK FAILS"], technical: [`${t6.attempts.length} attempt${t6.attempts.length === 1 ? "" : "s"}`, "Failed"] });
  return (
    <>
      <World>
        <TowerLamp state={sec < 0 ? "idle" : sec >= run.endSec ? (run.status === "failed" ? "failed" : "repaired") : "running"} />
        <RunBoard job={job} run={run} sec={sec} place={PLACE} />
      </World>
      <TaskNumbers station={ST} job={job} place={PLACE} />
      <FramePlates items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { failure, retries, rot, run, sec } = useScenario();
  const set = useRepair((s) => s.set);
  const restart = (patch: Parameters<typeof set>[0]) => {
    // reset() restores the step's defaults, so carry the other choices over
    const cur = useRepair.getState();
    player.reset();
    set({ failure: cur.failure, retries: cur.retries, retryOnTimeout: cur.retryOnTimeout, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label={`Task ${num(FAILED)}`} value={sec < 0 ? "—" : statusLabel(statusAt(run, FAILED, sec))} />
      <ControlsOverlay>
        <ControlSegmented<Failure> label="What-if · Task 6 has" value={failure} onChange={(v) => restart({ failure: v })} options={FAILURES} />
        <ControlSegmented<Retries> label="What-if · Max retries" value={String(retries) as Retries} onChange={(v) => restart({ retries: v })} options={RETRIES} />
        {failure === "hangs" && (
          <ControlSegmented<"off" | "on">
            label="Retry on timeout"
            value={rot ? "on" : "off"}
            onChange={(v) => restart({ retryOnTimeout: v })}
            options={[
              { value: "off", label: "Off" },
              { value: "on", label: "On" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { failure, retries, run, sec } = useScenario();
  const t6 = run.tasks[FAILED];
  const used = t6.attempts.filter((a) => a.startSec <= sec).length;
  const waited = t6.attempts.length > 1 ? Math.round((t6.attempts[1].startSec - t6.attempts[0].startSec) / 60) : 0;
  const done = sec >= t6.endSec;
  const facts: Fact[] = [
    { id: "attempts", label: "Attempts used", value: sec < 0 ? "—" : used, unit: "of " + (retries + 1), sub: `${retries} retr${retries === 1 ? "y" : "ies"} allowed (illustrative)`, live: !done },
    { id: "gap", label: "Start-to-start gap", value: waited ? waited : "—", unit: waited ? "min" : "", sub: waited ? "at least 2 min: a fixed minimum, no backoff" : "no retry happened" },
    { id: "result", label: `Task ${num(FAILED)} result`, value: done ? statusLabel(t6.status) : "—", sub: failure === "hangs" ? `timeout ${HANG_TIMEOUT_SEC / 60} min each attempt` : failure === "blip" ? "fails once, then works" : "fails every attempt", better: t6.status === "succeeded" ? "higher" : "lower" },
    { id: "run", label: "Run ends", value: sec >= run.endSec ? mmss(run.endSec) : "—", sub: "modelled run time (mm:ss)", live: sec < run.endSec },
  ];
  const rows: Array<{ at: number | undefined; line: string }> = t6.attempts.flatMap((a) => [
    { at: ms(T0, a.startSec), line: `● Task ${num(FAILED)} attempt ${a.n} starts` },
    { at: ms(T0, a.endSec), line: a.status === "succeeded" ? `✓ Attempt ${a.n} succeeds` : a.status === "timed_out" ? `✕ Attempt ${a.n} times out` : `✕ Attempt ${a.n} fails` },
  ]);
  rows.push({ at: ms(T0, run.endSec), line: run.status === "failed" ? "▲ The run ends Failed" : "✓ The run ends: every task succeeded" });
  const log = useTimedLog("s2", rows);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Retries",
  script: {
    duration: ms(T0, END) + 1500,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Night starts", at: T0 },
      { id: "six", label: "Task 6 runs", at: T0 + 990 * K },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "retry-counter", "run-timeline", "dispatch-board"]), context: [] },
  realNames: REAL_NAMES[2],
};
