"use client";

import { useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { BAY_H, usePassedEach } from "../spark-floor";
import { GAUGE, GaugeBoard, PlanBoard, useBoardProgress, useReveal } from "./boards";
import { AqePanel, SqlCard } from "./cards";
import { BROADCAST, fmtB, fmtShort, THRESHOLD_LABEL, THRESHOLDS, type Threshold } from "./data";
import { REAL_NAMES } from "./panels";
import { BroadcastRun, runAt, TL } from "./run";
import { useAqe, type BoardPin } from "./store";
import { bayCenter, gaugeAt, HUB_AT, ROLL_AT, ST } from "./world";

/* Step 4 · Mechanism — Switch sort-merge to broadcast at run time: the filtered side measured small, so the join is re-planned; a lower threshold (modelled) keeps sort-merge. */

const IDS: readonly Threshold[] = ["30m", "256k", "1k"];
/** Both rows of the readout share one scale, so the filtered side's bars are as tiny as they are. */
const SCALE = Math.max(...BROADCAST.orders.sizes);

function useChoice() {
  const threshold = useAqe((s) => s.threshold);
  const board = useAqe((s) => s.board);
  return { threshold, board, switched: BROADCAST.customers.total <= THRESHOLDS[threshold], real: threshold === "256k" };
}

function Scene() {
  const { threshold, switched, real } = useChoice();
  const progress = useBoardProgress(TL.replan, TL.replanEnd);
  const reveal = useReveal(TL.read);
  const [isRead, isReplan, isReduce] = usePassedEach([TL.read, TL.replan, TL.reduce]);
  const [gc, gr] = gaugeAt(1, 2);
  const [bc, br] = bayCenter(3);
  const label = THRESHOLD_LABEL[threshold];
  const items: PlateItem[] = [
    ...(isRead && !isReplan ? [{ id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 40, ring: "var(--focus-ring)", factory: ["FILTERED SIDE", `ONLY ${fmtB(BROADCAST.customers.total)}`], technical: ["map-output statistics", "customers, country = 'NO'"] } satisfies PlateItem] : []),
    ...(isReplan && !isReduce
      ? [
          {
            id: "decide",
            at: ROLL_AT,
            dx: -170,
            dy: -50,
            ring: switched ? "var(--success-text)" : "var(--warning-text)",
            factory: switched ? ["SMALL ENOUGH:", "BROADCAST IT"] : ["OVER THE LIMIT:", "KEEP SORT-MERGE"],
            technical: [`${fmtB(BROADCAST.customers.total)} ${switched ? "≤" : ">"} ${label}`, `autoBroadcastJoinThreshold${real ? "" : " (modelled)"}`],
          } satisfies PlateItem,
        ]
      : []),
    ...(isReduce
      ? [
          switched
            ? ({ id: "bench", at: [bc, br, BAY_H + 0.3], dx: -110, dy: 80, ring: "var(--success-text)", factory: ["A COPY ON EVERY", "WORKSTATION · LOCAL READ"], technical: ["BroadcastHashJoin", "AQEShuffleRead local"] } satisfies PlateItem)
            : ({ id: "hub", at: HUB_AT, dx: 50, dy: 64, factory: ["SORT-MERGE GOES ON", "BOTH SIDES THROUGH THE HUB"], technical: ["SortMergeJoin", "no switch (modelled)"] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <BroadcastRun switched={switched} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanBoard kase="broadcast" progress={progress} same={!switched} sub={switched ? undefined : "no switch: sort-merge stays (modelled)"} />
        <GaugeBoard
          x={GAUGE.x}
          y={GAUGE.y}
          title="STAGE GAUGES · REAL BYTES"
          rows={[
            { label: `orders · ${BROADCAST.shufflePartitions} partitions · ${fmtB(BROADCAST.orders.total)}`, sizes: BROADCAST.orders.sizes, scaleMax: SCALE, reveal },
            { label: `customers, filtered · ${fmtB(BROADCAST.customers.total)}`, sizes: BROADCAST.customers.sizes, scaleMax: SCALE, reveal },
          ]}
          foot={[
            { text: `${fmtB(BROADCAST.customers.total)} ${switched ? "≤" : ">"} ${label}${real ? " (this run)" : " (modelled)"}`, colour: switched ? "var(--success-text)" : "var(--warning-text)" },
            { text: `plan-time limit ${fmtShort(BROADCAST.planThreshold)}: began as sort-merge` },
          ]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const t = useT();
  const schedule = useSchedule();
  const { threshold, board, switched } = useChoice();
  const set = useAqe((s) => s.set);
  const text = useTransform(t, (v): string => (v < TL.replan || !switched ? "SortMergeJoin" : "BroadcastHashJoin"));
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { threshold?: Threshold; board?: BoardPin } = {}) => {
    const next = { threshold, board, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ threshold: "1k" });
    schedule(() => restart({ threshold: "256k" }), TL.end * 0.9);
  };
  return (
    <>
      <MiniOverlay label="Join node" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Threshold> label="Run-time threshold" value={threshold} onChange={(v) => restart({ threshold: v })} options={IDS.map((id) => ({ value: id, label: THRESHOLD_LABEL[id] }))} />
        <ControlSegmented<BoardPin> label="Plan board" value={board} onChange={(v) => set({ board: v })} options={[{ value: "run", label: "Follows run" }, { value: "initial", label: "Initial" }, { value: "final", label: "Final" }]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { threshold, switched, real } = useChoice();
  const facts: Fact[] = [
    { id: "join", label: "Join node", value: switched ? "BroadcastHashJoin" : "SortMergeJoin", sub: switched ? (real ? "switched at run time (real run)" : "switched (modelled)") : "kept (modelled)" },
    { id: "small", label: "Filtered side, measured", value: fmtB(BROADCAST.customers.total), sub: `orders side: ${fmtB(BROADCAST.orders.total)}` },
    { id: "limit", label: "Run-time threshold", value: THRESHOLD_LABEL[threshold], sub: real ? "this run's setting" : threshold === "30m" ? "the Databricks default" : "modelled" },
    { id: "sorts", label: "Sorts removed", value: switched ? 2 : 0, sub: "one under each side of the join", better: "higher" },
  ];
  const log = useTimedLog("s4", [
    { at: TL.boundary, line: "⏸ Both shuffle stages complete: execution pauses" },
    { at: TL.read, line: `● Gauges: filtered customers ${fmtB(BROADCAST.customers.total)}, orders ${fmtB(BROADCAST.orders.total)}` },
    { at: TL.replan, line: switched ? `● ${fmtB(BROADCAST.customers.total)} is under ${THRESHOLD_LABEL[threshold]}: re-plan as BroadcastHashJoin` : `▲ ${fmtB(BROADCAST.customers.total)} is over ${THRESHOLD_LABEL[threshold]}: the sort-merge join stays` },
    { at: switched ? TL.replan + 200 : undefined, line: "● Driver collects the small side and sends a copy to every worker" },
    { at: TL.reduce, line: switched ? "● Orders are read locally: no network fetch, no sorts" : "● Both sides are fetched through the hub and sorted" },
    { at: runAt(TL.reduce, switched ? 4 : 8) + 1300, line: switched ? "✓ Joined in place on every workstation" : "✓ Joined by sort-merge" },
  ]);
  return <AqePanel n={4} facts={facts} log={log} action={<SqlCard kase="broadcast" />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Broadcast",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pause", label: "Pause", at: TL.boundary },
      { id: "read", label: "Gauge read", at: TL.read },
      { id: "switch", label: "Decide", at: TL.replan },
      { id: "join", label: "Join", at: TL.reduce },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stage-gauge", "reference-sheet", "sorting-hub", "manager-bot", "pallet", "plan-card"]), context: [] },
  realNames: REAL_NAMES[4],
};
