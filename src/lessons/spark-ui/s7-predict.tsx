"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { answerOf, fmtMs, SparkUiScreen, stageOf, taskAt, type StageId } from "../repair-bay";
import { STRAGGLER, TIME_RATIO, x1 } from "./model";
import { PANELS, REAL_NAMES, STEP7_AFTER } from "./panels";
import { type Look, useSpark } from "./store";
import { ST } from "./world";
import { logOf, plateOffset, stageAt, WallScene } from "./wall";

/* Step 7 · Predict — which view answers "Why is stage 4 slow?" The wall shows the slow stage in the Stages tab; after the answer is locked in the learner opens each view and sees what it says. */

const P = 900;
const T = { open: P + 700, end: P + 1500 } as const;
const CORRECT = "1";
const LOOKS = [
  { value: "jobs" as const, label: "Jobs" },
  { value: "stage" as const, label: "Stage page" },
  { value: "executors" as const, label: "Executors" },
];

function Scene() {
  const { predictLocked } = useLessonRuntime();
  const look = useSpark((s) => s.look);
  const tech = useTechnical();
  const slow = answerOf("slowest-stage");
  const [hc, hr] = taskAt(17, STRAGGLER);
  const view = predictLocked ? look : null;
  const plates: PlateItem[] =
    view === null
      ? [{ id: "slow", at: stageAt(slow.stageId as StageId, 0.4), ...plateOffset(slow.stageId), ring: "var(--warning-text)", factory: ["THE SLOW LINE", "BUT WHY?"], technical: [`Stage ${slow.stageId} · Duration ${slow.value}`, "cause unknown"] }]
      : view === "jobs"
        ? [{ id: "jobs", at: stageAt(15), dx: -230, dy: 60, factory: ["JOBS TAB: THAT IT IS SLOW", "NOT WHY"], technical: ["Jobs tab", "job duration only"] }]
        : view === "stage"
          ? [{ id: "stage", at: [hc, hr, 2], dx: 30, dy: -20, ring: "var(--success-text)", factory: ["STAGE PAGE: WHY", "ONE SLOW PALLET, ONE SPILL"], technical: ["Stage page", `max ${x1(TIME_RATIO)} the median · 1 task spilled`] }]
          : [{ id: "exec", at: stageAt(18), dx: -130, dy: 70, factory: ["EXECUTORS TAB: MACHINES", "NOT ONE STAGE"], technical: ["Executors tab", "per-executor totals"] }];
  const screen =
    view === "jobs" ? (
      <SparkUiScreen tab="jobs" technical={tech} />
    ) : view === "stage" ? (
      <SparkUiScreen tab="tasks" stageId={17} section="summary" flag technical={tech} />
    ) : view === "executors" ? (
      <SparkUiScreen tab="executors" technical={tech} />
    ) : (
      <SparkUiScreen tab="stages" highlight={{ tab: "stages", row: String(slow.stageId) }} technical={tech} />
    );
  return <WallScene ring={slow.stageId} hot={view === "stage"} plates={plates} screen={screen} />;
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const look = useSpark((s) => s.look);
  const set = useSpark((s) => s.set);
  const slow = answerOf("slowest-stage");
  return (
    <>
      <MiniOverlay label="The slow stage" value={`Stage ${slow.stageId} · ${fmtMs(stageOf(slow.stageId).durationMs)}`} />
      <ControlsOverlay>
        {predictLocked ? (
          <ControlSegmented<Look> label="What-if · Open the view" value={look} onChange={(v) => set({ look: v })} options={LOOKS} />
        ) : (
          <ControlButton onClick={() => {}} disabled title="Lock in an answer first">
            Open the view
          </ControlButton>
        )}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const look = useSpark((s) => s.look);
  const p = predictOf(PANELS[7]);
  const reveal = PANELS[7].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const says: Record<Look, string> = { jobs: "That it is slow", stage: "Why: skew and spill", executors: "Machine totals" };
  const facts: Fact[] = [
    { id: "view", label: "View open", value: predictLocked ? LOOKS.find((l) => l.value === look)?.label ?? "" : "—", sub: predictLocked ? says[look] : "after you answer", live: predictLocked },
    { id: "ratio", label: "Max ÷ median (stage page)", value: x1(TIME_RATIO), sub: "real run: one task far above the rest" },
    { id: "spill", label: "Tasks that spilled", value: `${stageOf(17).tasksSpilled} of ${stageOf(17).tasks}`, sub: "stage 17, captured" },
    { id: "src", label: "Source", value: "Real run", sub: "open-source Spark on a laptop" },
  ];
  const log = logOf("s7", ["● A stage is slow: which view says why?", ...(predictLocked ? ["● The views are open: try each", look === "stage" ? "✓ The stage page shows the cause" : "▲ This view does not say why"] : [])]);
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP7_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Predict",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "open", label: "Open", at: T.open },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "pallet", "spill-puddle"]), context: [] },
  realNames: REAL_NAMES[7],
};
