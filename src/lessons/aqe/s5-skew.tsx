"use client";

import { useTransform } from "framer-motion";
import { useSim, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { slotTop, usePassedEach } from "../spark-floor";
import { GAUGE, GaugeBoard, PlanBoard, useBoardProgress, useReveal } from "./boards";
import { AqePanel, SqlCard } from "./cards";
import { fmtB, fmtShort, SKEW } from "./data";
import { REAL_NAMES } from "./panels";
import { runAt, SKEW_OFF, SKEW_ON, SkewRun, TL, workMs } from "./run";
import { useAqe, type BoardPin } from "./store";
import { gaugeAt, ROLL_AT, ST } from "./world";

/* Step 5 · Mechanism — Split skewed join partitions: one hot partition (real bytes) is split by map output; Off keeps it whole (modelled). */

const RATIO = Math.round(SKEW.hotBytes / SKEW.orders.median);
const HOT = new Set([SKEW.hot]);
const SLICES = new Set(SKEW_ON.flatMap((t, i) => (t.hot ? [i] : [])));
const MARKS = [
  { value: SKEW.factor * SKEW.orders.median, colour: "var(--info-fill)" },
  { value: SKEW.threshold, colour: "var(--warning-text)" },
];

function useChoice() {
  const on = useAqe((s) => s.skewOn);
  const board = useAqe((s) => s.board);
  return { on, board };
}

function Scene() {
  const { on } = useChoice();
  const progress = useBoardProgress(TL.replan, TL.replanEnd);
  const read = useReveal(TL.read);
  const replan = useReveal(TL.replan);
  const [isRead, isReplan, isReduce] = usePassedEach([TL.read, TL.replan, TL.reduce]);
  const [gc, gr] = gaugeAt(0, 2);
  const [hc, hr, hh] = slotTop(on ? 0 : 2, 0);
  const items: PlateItem[] = [
    ...(isRead && !isReplan ? [{ id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 40, ring: "var(--focus-ring)", factory: ["ONE HUGE PALLET", `${RATIO}× THE MEDIAN`], technical: [`partition ${SKEW.hot}: ${fmtB(SKEW.hotBytes)}`, `median ${fmtB(SKEW.orders.median)}`] } satisfies PlateItem] : []),
    ...(isReplan && !isReduce
      ? [
          on
            ? ({ id: "decide", at: ROLL_AT, dx: -170, dy: -50, ring: "var(--success-text)", factory: ["SKEWED: SPLIT IT", `${SKEW.pieces.length} WAYS`], technical: ["OptimizeSkewedJoin", `> ${SKEW.factor}× median and > ${fmtShort(SKEW.threshold)}`] } satisfies PlateItem)
            : ({ id: "decide", at: ROLL_AT, dx: -170, dy: -50, ring: "var(--warning-text)", factory: ["SKEW HANDLING OFF:", "IT STAYS WHOLE"], technical: ["skewJoin.enabled=false", "modelled"] } satisfies PlateItem),
        ]
      : []),
    ...(isReduce
      ? [
          on
            ? ({ id: "split", at: [hc, hr, hh + 0.2], dx: -190, dy: 40, ring: "var(--success-text)", factory: [`${SKEW.pieces.length} SLICES IN PARALLEL`], technical: ["PartialReducerPartitionSpec", `${SKEW.pieces.length} × ${fmtB(SKEW.pieces[0].dataSize ?? 0)}`] } satisfies PlateItem)
            : ({ id: "split", at: [hc, hr, hh + 0.2], dx: 30, dy: 50, ring: "var(--warning-text)", factory: ["ONE TASK HOLDS", "THE STAGE UP"], technical: ["slowest task", fmtB(SKEW.hotBytes)] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <SkewRun on={on} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanBoard kase="skew" progress={progress} same={!on} sub={on ? undefined : "skew handling off: join unchanged (modelled)"} />
        <GaugeBoard
          x={GAUGE.x}
          y={GAUGE.y}
          title="STAGE GAUGE · REAL BYTES"
          rows={[
            { label: `orders_skewed · ${SKEW.tasksBefore} partitions`, sizes: SKEW.orders.sizes, hot: HOT, marks: MARKS, scaleMax: SKEW.hotBytes, reveal: read },
            on
              ? { label: `${SKEW.tasksAfter} reads after · slowest ${fmtB(SKEW.largestAfter)}`, sizes: SKEW_ON.map((t) => t.bytes), hot: SLICES, scaleMax: SKEW.hotBytes, reveal: replan }
              : { label: `no split · slowest ${fmtB(SKEW.hotBytes)} (modelled)`, sizes: SKEW.orders.sizes, hot: HOT, scaleMax: SKEW.hotBytes, reveal: replan },
          ]}
          foot={[
            { text: `— ${SKEW.factor} × median = ${fmtB(SKEW.factor * SKEW.orders.median)}`, colour: "var(--info-fill)" },
            { text: `— threshold ${fmtShort(SKEW.threshold)} (default ${fmtShort(SKEW.defaultThreshold)})`, colour: "var(--warning-text)" },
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
  const { on, board } = useChoice();
  const set = useAqe((s) => s.set);
  const text = useTransform(t, (v) => fmtB(v < TL.replan || !on ? SKEW.hotBytes : SKEW.largestAfter));
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { skewOn?: boolean; board?: BoardPin } = {}) => {
    const next = { skewOn: on, board, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ skewOn: false });
    schedule(() => restart({ skewOn: true }), TL.end);
  };
  return (
    <>
      <MiniOverlay label="Slowest task" value={text} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "off"> label="Skew handling" value={on ? "on" : "off"} onChange={(v) => restart({ skewOn: v === "on" })} options={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} />
        <ControlSegmented<BoardPin> label="Plan board" value={board} onChange={(v) => set({ board: v })} options={[{ value: "run", label: "Follows run" }, { value: "initial", label: "Initial" }, { value: "final", label: "Final" }]} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { on } = useChoice();
  const slowest = on ? SKEW.largestAfter : SKEW.hotBytes;
  const facts: Fact[] = [
    { id: "slow", label: "Slowest task", value: fmtB(slowest), sub: on ? `was ${fmtB(SKEW.hotBytes)} (real sizes)` : "the whole hot partition", better: "lower" },
    { id: "reads", label: "Reads of the skewed side", value: on ? SKEW.tasksAfter : SKEW.tasksBefore, sub: on ? `${SKEW.pieces.length} are slices of partition ${SKEW.hot}` : "as planned", better: "lower" },
    { id: "hot", label: "Hot partition vs median", value: `${RATIO}×`, sub: `${fmtB(SKEW.hotBytes)} vs ${fmtB(SKEW.orders.median)}` },
    { id: "time", label: "Stage time (modelled)", value: `${Math.round((slowest / SKEW.hotBytes) * 100)}%`, sub: "of the unsplit run; time follows bytes", better: "lower" },
  ];
  const tasks = on ? SKEW_ON : SKEW_OFF;
  const log = useTimedLog("s5", [
    { at: TL.boundary, line: "⏸ Both shuffle stages complete: execution pauses" },
    { at: TL.read, line: `▲ Gauge: partition ${SKEW.hot} holds ${fmtB(SKEW.hotBytes)}, the median is ${fmtB(SKEW.orders.median)}` },
    { at: TL.replan, line: on ? `● Skewed: over ${SKEW.factor}× the median and over ${fmtShort(SKEW.threshold)}. Split into ${SKEW.pieces.length} slices` : "● Skew handling is off: the hot partition stays whole" },
    { at: TL.reduce, line: on ? `● ${SKEW.tasksAfter} reads run; each slice also reads ${fmtB(SKEW.otherSide)} of the other side` : "● The hot task starts beside four typical ones" },
    { at: runAt(TL.reduce, tasks.length) + workMs(slowestOf(on)), line: on ? `✓ Done: no task over ${fmtB(SKEW.largestAfter)}` : `▲ The stage waited for one ${fmtB(SKEW.hotBytes)} task` },
  ]);
  return <AqePanel n={5} facts={facts} log={log} action={<SqlCard kase="skew" />} />;
}

const slowestOf = (on: boolean) => (on ? SKEW.largestAfter : SKEW.hotBytes);

export const step5: StepDef = {
  station: ST,
  zone: "Skew split",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pause", label: "Pause", at: TL.boundary },
      { id: "read", label: "Gauge read", at: TL.read },
      { id: "split", label: "Split", at: TL.replan },
      { id: "join", label: "Join", at: TL.reduce },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stage-gauge", "pallet", "sorting-hub", "manager-bot", "plan-card"]), context: [] },
  realNames: REAL_NAMES[5],
};
