"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useTechnical } from "@/sim/context";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { JOBS, stageOf, STAGES, sum, SparkUiScreen, taskAt } from "../repair-bay";
import { PANELS, REAL_NAMES } from "./panels";
import { useSpark } from "./store";
import { ST } from "./world";
import { logOf, stageAt, WallScene } from "./wall";

/* Step 1 · Setup — the UI is a map of the plan you already know: the Jobs and Stages tabs on the wall, the same four lines and 38 pallets on the floor. A click on a stage lights its line. */

const TABS = ["jobs", "stages"] as const;
const OPTIONS = [
  { value: "jobs" as const, label: "Jobs" },
  { value: "stages" as const, label: "Stages" },
];
const TASKS = sum(STAGES.map((s) => s.tasks));
const T = { end: 1500 } as const;

function useRing() {
  const pick = useSpark((s) => s.pick);
  if (!pick) return null;
  return pick.tab === "jobs" ? ("all" as const) : pick.tab === "stages" ? Number(pick.row) : null;
}

function Scene() {
  const tab = useSpark((s) => s.tab);
  const pick = useSpark((s) => s.pick);
  const set = useSpark((s) => s.set);
  const tech = useTechnical();
  const ring = useRing();
  const [pc, pr] = taskAt(17, 3);
  const plates: PlateItem[] = [
    { id: "job", at: stageAt(15), dx: -230, dy: 60, ring: ring === "all" ? "var(--focus-ring)" : undefined, factory: ["THE WHOLE FLOOR = ONE JOB", "FOUR LINES, ONE QUERY"], technical: [`Job ${JOBS[0].id} (illustrative id)`, `${STAGES.length} stages · ${TASKS} tasks`] },
    { id: "stage", at: stageAt(17, 0.4), dx: 60, dy: -50, ring: typeof ring === "number" ? "var(--focus-ring)" : undefined, factory: ["ONE LINE = ONE STAGE", `S17 · ${stageOf(17).tasks} PALLETS`], technical: ["Stage 17", `${stageOf(17).tasks} tasks`] },
    { id: "task", at: [pc, pr, 0.5], dx: 20, dy: 90, factory: ["ONE PALLET = ONE TASK"], technical: ["Task: one partition's work"] },
  ];
  return (
    <WallScene
      ring={ring}
      plates={plates}
      screen={<SparkUiScreen tab={tab} tabs={TABS} onTab={(t) => set({ tab: t })} highlight={pick} onPick={(p) => set({ pick: p })} technical={tech} />}
    />
  );
}

function Overlays() {
  const tab = useSpark((s) => s.tab);
  const set = useSpark((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ tab: "jobs", pick: { tab: "jobs", row: String(JOBS[0].id) } });
    schedule(() => set({ tab: "stages", pick: null }), 1300);
    STAGES.forEach((s, i) => schedule(() => set({ pick: { tab: "stages", row: String(s.id) } }), 2000 + i * 1100));
  };
  return (
    <>
      <MiniOverlay label="The query" value={`${JOBS.length} job · ${STAGES.length} stages`} />
      <ControlsOverlay>
        <ControlSegmented<"jobs" | "stages"> label="Spark UI tab" value={tab === "jobs" ? "jobs" : "stages"} onChange={(v) => set({ tab: v, pick: null })} options={OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pick = useSpark((s) => s.pick);
  const facts: Fact[] = [
    { id: "job", label: "Jobs", value: JOBS.length, sub: `job ${JOBS[0].id}: illustrative id` },
    { id: "stages", label: "Stages", value: STAGES.length, sub: "one line each on the floor" },
    { id: "tasks", label: "Tasks", value: TASKS, sub: "one pallet each" },
    { id: "src", label: "Source", value: "Real run", sub: "open-source Spark on a laptop" },
  ];
  const log = logOf("s1", [
    "● The query ran as one job, four stages",
    "● Stage rows on the screen match the lines on the floor",
    ...(pick ? [pick.tab === "jobs" ? "✓ The job is the whole floor" : `✓ Stage ${pick.row}: one line, one row`] : []),
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "The wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "wall", label: "The wall", at: 0 },
      { id: "floor", label: "The floor", at: 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "line-segment", "pallet"]), context: [] },
  realNames: REAL_NAMES[1],
};
