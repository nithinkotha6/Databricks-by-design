import type { Station } from "@/sim/iso";
import {
  answerOf,
  DEMO,
  fmtIB,
  fmtMs,
  MISSIONS,
  opOf,
  SKEW_RATIOS,
  SPARK_VERSION,
  stageF,
  stageOf,
  stageStation,
  taskAt,
  tasksOfStage,
  taskStation,
  type MissionId,
  type StageId,
  type UiPick,
} from "../repair-bay";
import { sparkUi, sparkUiAqe } from "../repair-artifacts";

/*
 * Lesson 14.01 model: pure helpers over the Repair Bay kit's estate (the demo query is the REAL captured skewed join of 11.04: stages 15–18, 32 tasks in the join stage, one task spilled).
 * The mission answers come from `answerOf` (never typed here). Two numbers come from the second real capture in ../repair-artifacts (jobs with AQE off and on; the Sort node's metric names).
 */

export { SPARK_VERSION };

export const x1 = (n: number): string => `${n.toFixed(1)}×`;
/** Max ÷ median task time and rows of the join stage (captured). */
export const TIME_RATIO = SKEW_RATIOS.duration;
export const ROWS_RATIO = SKEW_RATIOS.records;

const JOIN = tasksOfStage(17);
/** The straggler (longest task) and the task that spilled of the join stage: real task indices. */
export const STRAGGLER = JOIN.reduce((b, t) => (t.durationMs > b.durationMs ? t : b), JOIN[0]).index;
export const SPILLED = answerOf("spilled-task").taskIndex ?? STRAGGLER;

export const PROVENANCE = `captured from a real run of open-source Apache Spark ${SPARK_VERSION} on a laptop; the Databricks Spark UI and query profile show more`;
export const MODELLED_NOTE = "Job id 6, the four-executor table and the time per operator are illustrative or modelled, and say so on screen.";
export const DATA_NOTE = DEMO.dataNote;

export const STAGE_ROLE: Record<number, string> = { 15: "SCAN CUSTOMERS", 16: "SCAN ORDERS", 17: "SORT AND JOIN", 18: "FINAL AGGREGATE" };

/** The second real capture (1,000,000-row join, AQE off then on): jobs, and the Sort node's metric names. */
export const AQE_FACTS = (() => {
  const off = sparkUi();
  const on = sparkUiAqe();
  const skipped = on.stages.filter((s) => s.status === "SKIPPED").length;
  const sort = off.sql.nodes.find((n) => n.nodeName === "Sort");
  return { jobsOff: off.jobs.length, jobsOn: on.jobs.length, skipped, sortMetrics: sort ? sort.metrics.map((m) => m.name) : [] };
})();

/* ── Missions ─────────────────────────────────────────────────────────────────────────────── */

const missionOf = (id: MissionId) => MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];

/** What a wrong click says: what that row actually shows, and what to look for. Never a failure. */
export function wrongHint(id: MissionId, p: UiPick): string {
  if ((id === "slowest-stage" || id === "largest-shuffle-read") && p.tab === "stages") {
    const s = stageOf(Number(p.row));
    return id === "slowest-stage" ? `Stage ${s.id} took ${fmtMs(s.durationMs)}. Look for a longer Duration.` : `Stage ${s.id} read ${fmtIB(s.shuffleReadBytes)} from the shuffle. Look for a bigger Shuffle Read.`;
  }
  if (id === "spilled-task" && p.tab === "tasks") {
    const t = JOIN.find((x) => `17:${x.index}` === p.row);
    return t ? `Task ${t.index} spilled ${fmtIB(t.memorySpilledBytes)}. Look for a task with a Spill figure.` : missionOf(id).hint;
  }
  if (id === "top-operator" && (p.tab === "sql" || p.tab === "profile")) {
    const o = opOf(p.row);
    return `${o.profileName} took ${fmtMs(o.timeMs)} (modelled). Look for a longer one.`;
  }
  return missionOf(id).hint;
}

export interface ZoomPlan {
  station: Station;
  stageId: number;
  task: number | null;
  /** World point the result plate labels. */
  at: readonly [number, number, number];
  factory: string[];
  technical: string[];
}

const centre = (id: StageId): readonly [number, number, number] => {
  const f = stageF(id);
  return [(f.c0 + f.c1) / 2, (f.r0 + f.r1) / 2, 0.2];
};

/** Where the camera goes when a mission is answered: the stage's line, the task's pad, or the stage that holds the operator. */
export function zoomOf(id: MissionId): ZoomPlan {
  const a = answerOf(id);
  const stage = a.stageId as StageId;
  if (id === "spilled-task") {
    const i = a.taskIndex ?? SPILLED;
    const [c, r] = taskAt(17, i);
    return { station: taskStation(17, i), stageId: 17, task: i, at: [c, r, 0.6], factory: ["THIS PALLET SPILLED", "THE WORK TABLE WAS TOO SMALL"], technical: [`Task 17.${i}`, a.value] };
  }
  const st = stageOf(stage);
  if (id === "slowest-stage") return { station: stageStation(stage), stageId: stage, task: null, at: centre(stage), factory: ["THE SLOWEST LINE", `S${stage} · ${fmtMs(st.durationMs)}`], technical: [`Stage ${stage} · ${roleOf(stage)}`, `Duration ${a.value}`] };
  if (id === "largest-shuffle-read") return { station: stageStation(stage), stageId: stage, task: null, at: centre(stage), factory: ["MOST FETCHED FROM THE HUB", `S${stage} · ${a.value}`], technical: [`Stage ${stage} · ${roleOf(stage)}`, `Shuffle Read ${a.value}`] };
  const o = opOf(a.opId ?? "0");
  return { station: stageStation(stage), stageId: stage, task: null, at: centre(stage), factory: [o.profileName.toUpperCase(), `MOST TIME · ${a.value}`], technical: [o.profileName, `${a.value} (modelled)`] };
}

function roleOf(stage: number): string {
  return STAGE_ROLE[stage]?.toLowerCase() ?? "";
}

/** The click that answers a mission (what "Show me" plays). */
export function answerPick(id: MissionId): UiPick {
  const a = answerOf(id);
  return { tab: a.tab, row: a.row };
}
