"use client";

import { useTransform } from "framer-motion";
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
import { COALESCE, coalesceGroups, fmtB, TARGET_LABEL, TARGETS, type Target } from "./data";
import { REAL_NAMES } from "./panels";
import { CoalesceRun, runAt, TL } from "./run";
import { useAqe, type BoardPin } from "./store";
import { gaugeAt, ghostAt, HUB_AT, ST } from "./world";

/* Step 3 · Mechanism — Coalesce small shuffle partitions: the real 200 partitions merge; a smaller target (modelled) merges them less. */

const TARGET_IDS: readonly Target[] = ["64m", "4k", "1k"];

function useChoice() {
  const target = useAqe((s) => s.target);
  const board = useAqe((s) => s.board);
  const groups = coalesceGroups(COALESCE.sizes, TARGETS[target]);
  return { target, board, groups, real: target === "64m" };
}

function Scene() {
  const { target, groups, real } = useChoice();
  const progress = useBoardProgress(TL.replan, TL.replanEnd);
  const read = useReveal(TL.read);
  const replan = useReveal(TL.replan);
  const [isRead, isReplan, isReduce] = usePassedEach([TL.read, TL.replan, TL.reduce]);
  const [gc, gr] = gaugeAt(0, 1);
  const [fc, fr] = ghostAt(2);
  const items: PlateItem[] = [
    ...(isRead && !isReplan ? [{ id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 40, ring: "var(--focus-ring)", factory: ["GAUGE READS", `${COALESCE.nonEmpty} OF ${COALESCE.planned} HAVE DATA`], technical: ["map-output statistics", `${fmtB(COALESCE.total)} in all`] } satisfies PlateItem] : []),
    ...(isReplan && !isReduce ? [{ id: "merge", at: HUB_AT, dx: 50, dy: 64, factory: ["NEIGHBOURS MERGE", `UP TO ${TARGET_LABEL[target]}`], technical: ["CoalesceShufflePartitions", `advisory size ${TARGET_LABEL[target]}${real ? "" : " (modelled)"}`] } satisfies PlateItem] : []),
    {
      id: "tasks",
      at: [fc, fr, 0.4],
      dx: -60,
      dy: -14,
      factory: isReplan ? [`${groups.length} ${groups.length === 1 ? "TASK" : "TASKS"}, NOT ${COALESCE.planned}`] : [`× ${COALESCE.planned} TASKS PLANNED`],
      technical: isReplan ? [`AQEShuffleRead coalesced`, `${groups.length} partition specs${real ? "" : " (modelled)"}`] : ["Exchange", `${COALESCE.planned} shuffle partitions`],
    },
  ];
  return (
    <>
      <World>
        <CoalesceRun adaptive groups={groups} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanBoard kase="coalesce" progress={progress} />
        <GaugeBoard
          x={GAUGE.x}
          y={GAUGE.y}
          title="STAGE GAUGE · REAL BYTES"
          rows={[
            { label: `${COALESCE.planned} partitions · ${COALESCE.nonEmpty} hold data`, sizes: COALESCE.sizes, groups, reveal: read, groupsReveal: replan },
            { label: `${groups.length} ${groups.length === 1 ? "task" : "tasks"} after${real ? "" : " (modelled)"}`, sizes: groups.map((g) => g.bytes), reveal: replan },
          ]}
          foot={[{ text: `target ${TARGET_LABEL[target]}${real ? " · the real run" : " · modelled from the real sizes"}` }]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const t = useT();
  const schedule = useSchedule();
  const { target, board, groups } = useChoice();
  const set = useAqe((s) => s.set);
  const text = useTransform(t, (v) => (v < TL.replan ? `${COALESCE.planned} planned` : `${COALESCE.planned} → ${groups.length}`));
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { target?: Target; board?: BoardPin } = {}) => {
    const next = { target, board, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ target: "1k" });
    schedule(() => restart({ target: "64m" }), TL.end * 0.85);
  };
  return (
    <>
      <MiniOverlay label="Reduce tasks" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Target> label="Target size" value={target} onChange={(v) => restart({ target: v })} options={TARGET_IDS.map((id) => ({ value: id, label: TARGET_LABEL[id] }))} />
        <ControlSegmented<BoardPin> label="Plan board" value={board} onChange={(v) => set({ board: v })} options={[{ value: "run", label: "Follows run" }, { value: "initial", label: "Initial" }, { value: "final", label: "Final" }]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { target, groups, real } = useChoice();
  const largest = Math.max(...groups.map((g) => g.bytes));
  const facts: Fact[] = [
    { id: "tasks", label: "Reduce tasks", value: `${COALESCE.planned} → ${groups.length}`, sub: real ? "the real run" : "modelled from the real sizes", better: "lower" },
    { id: "data", label: "Partitions with data", value: `${COALESCE.nonEmpty} of ${COALESCE.planned}`, sub: `${fmtB(COALESCE.total)} measured` },
    { id: "largest", label: "Largest task", value: fmtB(largest), sub: `target ${TARGET_LABEL[target]}` },
    { id: "saved", label: "Tasks no longer launched", value: COALESCE.planned - groups.length, sub: "scheduling work saved", better: "higher" },
  ];
  const log = useTimedLog("s3", [
    { at: TL.boundary, line: "⏸ Map stage complete: execution pauses" },
    { at: TL.read, line: `● Gauge: ${COALESCE.nonEmpty} of ${COALESCE.planned} shuffle partitions hold data (${fmtB(COALESCE.total)})` },
    { at: TL.replan, line: `● Neighbouring partitions merge up to ${TARGET_LABEL[target]}: ${groups.length} ${groups.length === 1 ? "task" : "tasks"}${real ? "" : " (modelled)"}` },
    { at: TL.reduce, line: "● Reduce stage runs on the coalesced plan" },
    { at: runAt(TL.reduce, groups.length) + 1300, line: `✓ Done with ${groups.length} ${groups.length === 1 ? "task" : "tasks"} instead of ${COALESCE.planned}` },
  ]);
  return <AqePanel n={3} facts={facts} log={log} action={<SqlCard kase="coalesce" />} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Coalesce",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pause", label: "Pause", at: TL.boundary },
      { id: "read", label: "Gauge read", at: TL.read },
      { id: "merge", label: "Merge", at: TL.replan },
      { id: "reduce", label: "Reduce", at: TL.reduce },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stage-gauge", "pallet", "sorting-hub", "manager-bot", "plan-card"]), context: [] },
  realNames: REAL_NAMES[3],
};
