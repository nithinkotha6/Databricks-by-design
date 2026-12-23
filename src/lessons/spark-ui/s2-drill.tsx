"use client";

import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { MigPanel } from "../migration/panel";
import { answerOf, fmtMs, JOBS, SparkUiScreen, STAGES, stageOf, taskAt, type SparkUiTab, type StageId } from "../repair-bay";
import { backToWall, MissionCard, pickRow, useMissionCtx, useWallReset, type MissionCtx } from "./missions";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, stageAt, WallScene } from "./wall";

/* Step 2 · Mechanism — drill down: jobs, then stages, then tasks. Mission: the slowest stage; the right click flies the factory to that line and back. */

const IDS = ["slowest-stage"] as const;
const TABS = ["jobs", "stages", "tasks"] as const;
type Level = (typeof TABS)[number];
const LEVELS = [
  { value: "jobs" as const, label: "Jobs" },
  { value: "stages" as const, label: "Stages" },
  { value: "tasks" as const, label: "Tasks" },
];
const STAGE_OPTIONS = STAGES.map((s) => ({ value: String(s.id), label: `S${s.id}` }));
const T = { end: 1500 } as const;

const levelOf = (tab: SparkUiTab): Level => (tab === "jobs" || tab === "tasks" ? tab : "stages");

function Scene() {
  const ctx = useMissionCtx(IDS);
  useWallReset();
  const tab = useSpark((s) => s.tab);
  const stageId = useSpark((s) => s.stageId);
  const pick = useSpark((s) => s.pick);
  const done = useSpark((s) => s.done);
  const set = useSpark((s) => s.set);
  const tech = useTechnical();
  const level = levelOf(tab);
  const ring = level === "tasks" ? stageId : pick?.tab === "stages" ? Number(pick.row) : level === "jobs" ? "all" : null;
  const [pc, pr] = taskAt(17, 3);
  const text: Record<Level, Pick<PlateItem, "at" | "factory" | "technical" | "dx" | "dy">> = {
    jobs: { at: stageAt(15), dx: -230, dy: 60, factory: ["JOBS TAB: THE WHOLE FLOOR", "ONE ROW PER JOB"], technical: ["Jobs tab", "one row per job"] },
    stages: { at: stageAt(17, 0.4), dx: 60, dy: -50, factory: ["STAGES TAB: ONE ROW PER LINE", "COMPARE DURATION"], technical: ["Stages tab", "one row per stage"] },
    tasks: { at: [pc, pr, 0.5], dx: 20, dy: 90, factory: [`TASKS: ONE ROW PER PALLET OF S${stageId}`], technical: [`Stage ${stageId} · Tasks table`] },
  };
  const plates: PlateItem[] = [{ id: "level", ring: "var(--focus-ring)", ...text[level] }];
  return (
    <WallScene
      ring={ring}
      hot={done.length > 0 && stageId === 17 && level === "tasks"}
      plates={plates}
      screen={<SparkUiScreen tab={tab} tabs={TABS} stageId={stageId} onTab={(t) => !useSpark.getState().zoom && set({ tab: t })} highlight={pick} onPick={(p) => pickRow(ctx, p)} flag={done.length > 0} technical={tech} />}
    />
  );
}

function Overlays() {
  const ctx: MissionCtx = useMissionCtx(IDS);
  const tab = useSpark((s) => s.tab);
  const stageId = useSpark((s) => s.stageId);
  const zoom = useSpark((s) => s.zoom);
  const set = useSpark((s) => s.set);
  const showMe = () => {
    const a = answerOf("slowest-stage");
    set({ tab: "jobs", pick: null, wrong: null });
    ctx.schedule(() => pickRow(ctx, { tab: "jobs", row: String(JOBS[0].id) }), 900);
    ctx.schedule(() => pickRow(ctx, { tab: "stages", row: a.row }), 2400);
  };
  return (
    <>
      <MiniOverlay label="Looking at" value={tab === "jobs" ? `${JOBS.length} job` : tab === "stages" ? `${STAGES.length} stages` : `S${stageId} · ${stageOf(stageId).tasks} tasks`} />
      <ControlsOverlay>
        <ControlSegmented<Level> label="Drill down" value={levelOf(tab)} onChange={(v) => !zoom && set({ tab: v, pick: null })} options={LEVELS} />
        {tab === "tasks" && <ControlSegmented<string> label="Stage" value={String(stageId)} onChange={(v) => !zoom && set({ stageId: Number(v) as StageId, pick: null })} options={STAGE_OPTIONS} />}
        {zoom && <ControlButton onClick={() => backToWall(ctx)}>Back to the wall</ControlButton>}
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const tab = useSpark((s) => s.tab);
  const stageId = useSpark((s) => s.stageId);
  const done = useSpark((s) => s.done);
  const a = answerOf("slowest-stage");
  const found = done.includes("slowest-stage");
  const facts: Fact[] = [
    { id: "level", label: "You are on", value: tab === "jobs" ? "Jobs" : tab === "stages" ? "Stages" : "Tasks", sub: "jobs → stages → tasks" },
    { id: "tasks", label: "Tasks in the stage", value: stageOf(stageId).tasks, sub: `stage ${stageId}`, live: tab === "tasks" },
    { id: "slow", label: "Slowest stage", value: found ? `Stage ${a.stageId}` : "—", sub: found ? fmtMs(stageOf(a.stageId).durationMs) : "find it in the Stages tab" },
    { id: "src", label: "Source", value: "Real run", sub: "open-source Spark on a laptop" },
  ];
  const log = logOf("s2", [
    "● Jobs tab: one job",
    ...(tab !== "jobs" ? ["● Its stages are listed"] : []),
    ...(tab === "tasks" ? [`● Stage ${stageId}: its tasks`] : []),
    ...(found ? [`✓ Slowest stage found: ${a.stageId}`] : []),
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} action={<MissionCard ids={IDS} />} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Drill down",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "jobs", label: "Jobs", at: 0 },
      { id: "drill", label: "Drill down", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "line-segment", "pallet"]), context: [] },
  realNames: REAL_NAMES[2],
};
