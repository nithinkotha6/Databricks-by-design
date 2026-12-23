"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { DagBoard, PREDICT_JOB, statusLabel, statusAt } from "../dispatch-tower";
import { keysWith, predictRun, tally, type FailPick } from "./model";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { usePlayheadSec } from "./run";
import { belowBoard, DAG, FramePlates, mmss, Scaled, ST, ticketAt, type FramePlate } from "./scene";
import { useJobs } from "./store";

/* Step 6 · Predict: task B fails: what runs, and what is skipped? The answer is the estate's `runDag(PREDICT_JOB, PREDICT_OUTCOMES)`; the what-if fails A or C instead. Durations are MODELLED. */

const P = 900;
const START = P + 500;
const MS = 7;
const LONGEST = Math.max(...(["A", "B", "C"] as const).map((k) => predictRun(k).endSec));
const T = { predict: P, start: START, end: START + LONGEST * MS + 1100 } as const;
const CORRECT = "1";
const PICKS: { value: FailPick; label: string }[] = [
  { value: "B", label: "B" },
  { value: "C", label: "C" },
  { value: "A", label: "A" },
];

function useRun() {
  const fail = useJobs((s) => s.fail);
  const t = usePlayheadSec(START, MS, 5);
  const run = predictRun(fail);
  return { fail, t, run, done: t >= run.endSec };
}

function Scene() {
  const { fail, t, run, done } = useRun();
  const plates: FramePlate[] =
    fail === "B" && done
      ? [
          { id: "d", at: ticketAt(ST, PREDICT_JOB, "D"), dx: -150, dy: belowBoard(PREDICT_JOB, "D"), factory: ["D · UPSTREAM FAILED", "NEEDS ALL SUCCEEDED"], technical: ["Upstream failed", "run if All succeeded: B failed"] },
          { id: "g", at: ticketAt(ST, PREDICT_JOB, "G"), dx: 20, dy: belowBoard(PREDICT_JOB, "G") + 8, factory: ["G · EXCLUDED", "C DID NOT FAIL"], technical: ["Excluded", "run if At least one failed: none did"] },
        ]
      : [];
  return (
    <>
      <World>
        <Scaled>
          <DagBoard {...DAG} job={PREDICT_JOB} at={{ run, t }} title={`predict-job · task ${fail} fails`} />
        </Scaled>
      </World>
      <FramePlates items={plates} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { fail, t, run } = useRun();
  const set = useJobs((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it; a locked-in answer stays locked.
  const restart = (next: FailPick) => {
    player.reset();
    set({ fail: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Run clock · modelled" value={mmss(Math.min(t, run.endSec))} />
      <ControlsOverlay>
        {predictLocked && <ControlSegmented<FailPick> label="What-if · the task that fails" value={fail} onChange={restart} options={PICKS} />}
        <ControlButton onClick={() => restart(fail)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { fail, t, run, done } = useRun();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const n = tally(run);
  const facts: Fact[] = [
    { id: "ran", label: "Ran and succeeded", value: done ? n.ran : "—", sub: done ? keysWith(run, "succeeded") : "after you answer", live: predictLocked && !done },
    { id: "failed", label: statusLabel("failed"), value: done ? n.failed : "—", sub: done ? keysWith(run, "failed") : `task ${fail} fails` },
    { id: "up", label: statusLabel("upstream_failed"), value: done ? n.upstream : "—", sub: done ? keysWith(run, "upstream_failed") : "never ran" },
    { id: "ex", label: statusLabel("excluded"), value: done ? n.excluded : "—", sub: done ? keysWith(run, "excluded") : "never ran" },
  ];
  const log = useTimedLog("s6", [
    { at: P + 1, line: "● Eight tasks; task B is going to fail, with no retries" },
    { at: START, line: "● A runs, then B and C side by side" },
    ...(t >= statusAtEnd(run, "B") ? [{ at: START + 1, line: `✕ B failed (${statusLabel(statusAt(run, "B", t))})` }] : []),
    ...(done ? [{ at: START + 2, line: `✓ ${n.ran} ran · ${n.upstream} Upstream failed · ${n.excluded} Excluded` }] : []),
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

const statusAtEnd = (run: ReturnType<typeof predictRun>, key: string): number => run.tasks[key].endSec;

export const step6: StepDef = {
  station: ST,
  zone: "Failure",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: T.predict, gate: "predict" },
      { id: "run", label: "Run", at: T.start },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "dependency-arrow", "dispatch-board", "run-strip"]), context: [] },
  realNames: REAL_NAMES[6],
};
