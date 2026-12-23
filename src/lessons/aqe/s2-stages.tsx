"use client";

import { useMotionValue, useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { usePassedEach } from "../spark-floor";
import { GAUGE, GaugeBoard, PlanBoard, useBoardProgress, useReveal } from "./boards";
import { AqePanel, SqlCard } from "./cards";
import { COALESCE, coalesceGroups, fmtB, TARGETS, WAVES_OFF } from "./data";
import { REAL_NAMES } from "./panels";
import { CoalesceRun, reduceAt, runAt, TL } from "./run";
import { useAqe, type BoardPin } from "./store";
import { gaugeAt, ghostAt, HUB_AT, ROLL_AT, ST } from "./world";

/* Step 2 · Mechanism — Query stages: the run pauses at the shuffle boundary; the gauge reads real sizes; the plan is redrawn (Adaptive off: it is not). */

const GROUPS = coalesceGroups(COALESCE.sizes, TARGETS["64m"]);

function useAdaptive() {
  const adaptive = useAqe((s) => s.adaptive);
  const board = useAqe((s) => s.board);
  return { adaptive, board };
}

function Scene() {
  const { adaptive } = useAdaptive();
  const start = reduceAt(adaptive);
  const progress = useBoardProgress(TL.replan, TL.replanEnd);
  const reveal = useReveal(TL.read);
  const dark = useMotionValue(0);
  const [boundary, read, replan, reduce] = usePassedEach([TL.boundary, TL.read, TL.replan, start]);
  const [gc, gr] = gaugeAt(0, 1);
  const [fc, fr] = ghostAt(2);
  const planned = !reduce;
  const items: PlateItem[] = [
    ...(boundary && !reduce
      ? [{ id: "stage", at: HUB_AT, dx: 50, dy: 64, factory: ["STAGE DONE", adaptive ? "EXECUTION PAUSES" : "NO PAUSE: GOES ON"], technical: ["ShuffleQueryStage 0", adaptive ? "materialized, then pause" : "AQE off: no query stages"] } satisfies PlateItem]
      : []),
    ...(adaptive && read && !reduce ? [{ id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 40, ring: "var(--focus-ring)", factory: ["GAUGE READS", "THE REAL SIZES"], technical: ["map-output statistics", `${fmtB(COALESCE.total)} in ${COALESCE.nonEmpty} partitions`] } satisfies PlateItem] : []),
    ...(adaptive && replan && !reduce ? [{ id: "plan", at: ROLL_AT, dx: -150, dy: -50, factory: ["MANAGER RE-PLANS", "THE REST"], technical: ["re-optimize", "the unrun plan"] } satisfies PlateItem] : []),
    {
      id: "tasks",
      at: [fc, fr, 0.4],
      dx: -60,
      dy: -14,
      factory: planned ? [`× ${COALESCE.planned} TASKS PLANNED`] : adaptive ? [`${COALESCE.tasks} TASK, NOT ${COALESCE.planned}`] : [`× ${COALESCE.planned} TASKS`, `${WAVES_OFF} WAVES (MODELLED)`],
      technical: planned ? ["Exchange", `${COALESCE.planned} shuffle partitions`] : adaptive ? ["AQEShuffleRead coalesced", `CoalescedPartitionSpec(0, ${COALESCE.planned})`] : ["AQE off", `${COALESCE.planned} reduce tasks`],
    },
  ];
  return (
    <>
      <World>
        <CoalesceRun adaptive={adaptive} groups={GROUPS} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanBoard kase="coalesce" progress={progress} same={!adaptive} sub={adaptive ? undefined : "AQE off: the initial plan runs as planned"} />
        <GaugeBoard
          x={GAUGE.x}
          y={GAUGE.y}
          title="STAGE GAUGE · REAL BYTES"
          rows={[{ label: `${COALESCE.planned} shuffle partitions · ${COALESCE.nonEmpty} hold data`, sizes: COALESCE.sizes, reveal: adaptive ? reveal : dark }]}
          foot={[{ text: adaptive ? `${fmtB(COALESCE.total)} in all · largest ${fmtB(COALESCE.max)}` : "not read: AQE is off" }]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const t = useT();
  const schedule = useSchedule();
  const { adaptive, board } = useAdaptive();
  const set = useAqe((s) => s.set);
  const text = useTransform(t, (v) => {
    const start = reduceAt(adaptive);
    return v < start ? `${COALESCE.planned} planned` : adaptive ? `${COALESCE.tasks} (coalesced)` : `${COALESCE.planned} (as planned)`;
  });
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { adaptive?: boolean; board?: BoardPin } = {}) => {
    const next = { adaptive, board, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ adaptive: false });
    schedule(() => restart({ adaptive: true }), TL.end * 0.75 + 400);
  };
  return (
    <>
      <MiniOverlay label="Reduce tasks" value={text} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off"> label="Adaptive" value={adaptive ? "on" : "off"} onChange={(v) => restart({ adaptive: v === "on" })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ControlSegmented<BoardPin> label="Plan board" value={board} onChange={(v) => set({ board: v })} options={[{ value: "run", label: "Follows run" }, { value: "initial", label: "Initial" }, { value: "final", label: "Final" }]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { adaptive } = useAdaptive();
  const start = reduceAt(adaptive);
  const facts: Fact[] = [
    { id: "tasks", label: "Reduce tasks", value: adaptive ? COALESCE.tasks : COALESCE.planned, sub: adaptive ? "after coalescing (real run)" : "as planned", better: "lower" },
    { id: "data", label: "Partitions with data", value: `${COALESCE.nonEmpty} of ${COALESCE.planned}`, sub: `${fmtB(COALESCE.total)} measured` },
    { id: "pause", label: "Pauses at a boundary", value: adaptive ? 1 : 0, sub: adaptive ? "ShuffleQueryStage 0" : "no query stages" },
    { id: "waves", label: "Task waves (modelled)", value: adaptive ? 1 : WAVES_OFF, sub: "on this floor's 32 slots", better: "lower" },
  ];
  const log = useTimedLog("s2", [
    { at: TL.map, line: "● Map stage runs: scan and partial sum on 4 pallets" },
    { at: TL.write, line: "● Shuffle write: each pallet's output goes to the hub" },
    { at: TL.boundary, line: adaptive ? "⏸ Query stage complete: execution pauses" : "● Stage complete: no pause, the plan runs as written" },
    { at: adaptive ? TL.read : undefined, line: `● Gauge read: ${COALESCE.nonEmpty} of ${COALESCE.planned} partitions hold data, ${fmtB(COALESCE.total)}` },
    { at: adaptive ? TL.replan : undefined, line: "● Floor manager re-plans the rest of the query" },
    { at: start, line: adaptive ? `● Reduce stage starts on the new plan: ${COALESCE.tasks} task` : `● Reduce stage starts: ${COALESCE.planned} planned tasks` },
    { at: runAt(start, adaptive ? 1 : 8) + 1300, line: adaptive ? "✓ Done: the plan was corrected from measurements" : `✓ Done: ${WAVES_OFF} waves of tasks, most of them empty` },
  ]);
  return <AqePanel n={2} facts={facts} log={log} action={<SqlCard kase="coalesce" />} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Stages",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "map", label: "Map stage", at: 0 },
      { id: "pause", label: "Pause", at: TL.boundary },
      { id: "read", label: "Gauge read", at: TL.read },
      { id: "replan", label: "Re-plan", at: TL.replan },
      { id: "reduce", label: "Reduce", at: TL.reduce },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stage-gauge", "manager-bot", "sorting-hub", "blueprint-roll", "pallet", "plan-card"]), context: [] },
  realNames: REAL_NAMES[2],
};
