"use client";

import { useTransform } from "framer-motion";
import { useT, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { slotTop, usePassedEach, type PalletSize } from "../spark-floor";
import { BOARD, GaugeBoard, useReveal } from "./boards";
import { AqePanel } from "./cards";
import { fmtB, SKEW } from "./data";
import { Gauge, Hub, TinyFiles } from "./parts";
import { REAL_NAMES } from "./panels";
import { MapStage, PlanningLights, ReduceTask, runAt, TL, type MapPallet } from "./run";
import { useAqe, type Limit } from "./store";
import { bayCenter, gaugeAt, ROLL_AT, ST } from "./world";

/* Step 7 · Trade-off — What AQE can't fix: the same pause, the same gauge, the same manager: and nothing that helps. All three scenes are illustrative. */

const SLOW = 2400;
const EVEN = Array.from({ length: 20 }, () => SKEW.orders.median);
const FILES = Array.from({ length: 40 }, () => 1);
const LIMITS: readonly Limit[] = ["files", "agg", "udf"];
const LABEL: Record<Limit, string> = { files: "Tiny files", agg: "Hot group", udf: "Slow UDF" };

interface Task {
  bay: number;
  pad: number;
  size: PalletSize;
  skewed?: boolean;
  ms: number;
}

const INFO: Record<
  Limit,
  { problem: string; where: string; fix: string; answer: string; gauge: readonly number[]; tasks: readonly Task[]; hotAt?: [number, number]; foot: string[]; row1: string; row2: string; hot1?: ReadonlySet<number> }
> = {
  files: {
    problem: "Many tiny files",
    where: "The scan stage",
    fix: "OPTIMIZE (compact files)",
    answer: "scan: not its job",
    gauge: EVEN,
    tasks: [{ bay: 0, pad: 0, size: "small", ms: 600 }],
    foot: ["The scan runs before any shuffle: nothing to measure.", "AQE can still coalesce what comes after.", "Fix the layout: compact the files (OPTIMIZE)."],
    row1: "AQE reads: no shuffle has run yet at the scan",
    row2: "Scan: one tiny task per file (illustrative)",
  },
  agg: {
    problem: "A hot group in a GROUP BY",
    where: "One reduce task",
    fix: "Salt the key, or aggregate in two steps",
    answer: "no join to split",
    gauge: SKEW.orders.sizes,
    tasks: [
      { bay: 2, pad: 0, size: "huge", skewed: true, ms: SLOW },
      { bay: 0, pad: 0, size: "small", ms: 300 },
      { bay: 1, pad: 0, size: "small", ms: 300 },
      { bay: 3, pad: 0, size: "small", ms: 300 },
    ],
    hotAt: [2, 0],
    foot: ["Skew handling is for joins; a GROUP BY has none.", "The hot group stays in one task.", "Fix: salt the key or aggregate in two steps."],
    row1: "AQE sees the hot partition (real run's sizes)",
    row2: "After AQE: the same (illustrative GROUP BY)",
  },
  udf: {
    problem: "A slow Python UDF",
    where: "Every task",
    fix: "Built-in functions",
    answer: "the sizes are even",
    gauge: EVEN,
    tasks: [0, 1, 2, 3].map((bay) => ({ bay, pad: 0, size: "medium" as const, ms: SLOW })),
    foot: ["AQE measures bytes, not seconds per row.", "Even sizes: nothing to merge or split.", "Fix: built-in functions, not a Python UDF."],
    row1: "AQE sees even partitions (illustrative)",
    row2: "Time per task (modelled): all slow",
  },
};

const MAP: readonly MapPallet[] = [0, 1, 2, 3].map((i) => ({ bay: i, pad: 0, door: i, size: "medium" }));

function useChoice() {
  return useAqe((s) => s.limit);
}

function Scene() {
  const limit = useChoice();
  const info = INFO[limit];
  const read = useReveal(TL.read);
  const replan = useReveal(TL.replan);
  const [isRead, isReplan] = usePassedEach([TL.read, TL.replan]);
  const run = runAt(TL.reduce, info.tasks.length);
  const [gc, gr] = gaugeAt(0, 1);
  const [pc, pr, ph] = slotTop(info.hotAt?.[0] ?? 1, info.hotAt?.[1] ?? 0);
  const [bc, br] = bayCenter(1);
  const items: PlateItem[] = [
    ...(limit === "files" && isRead ? [{ id: "files", at: [10.2, 9.2, 0.3], dx: 20, dy: -36, factory: ["× 5,000 TINY FILES", "ILLUSTRATIVE"], technical: ["scan stage", "before any shuffle"] } satisfies PlateItem] : []),
    ...(limit === "agg" && isReplan ? [{ id: "hot", at: [pc, pr, ph + 0.2], dx: 30, dy: 50, ring: "var(--warning-text)", factory: ["ONE HOT GROUP", "STAYS ONE TASK"], technical: ["HashAggregate", "no join: no split"] } satisfies PlateItem] : []),
    ...(limit === "udf" && isReplan ? [{ id: "udf", at: [bc, br, 1.1], dx: -190, dy: 40, ring: "var(--warning-text)", factory: ["EVERY TASK IS SLOW", "THE BYTES LOOK EVEN"], technical: ["Python UDF", "seconds per row are unseen"] } satisfies PlateItem] : []),
    ...(isRead && !isReplan ? [{ id: "gauge", at: [gc, gr, 0.8], dx: -190, dy: 40, ring: "var(--focus-ring)", factory: ["GAUGE READS", "THE SIZES"], technical: ["map-output statistics", "bytes per partition"] } satisfies PlateItem] : []),
    ...(isReplan ? [{ id: "decide", at: ROLL_AT, dx: -150, dy: -50, factory: ["NOTHING TO CHANGE"], technical: ["no AQE rule applies", "plan unchanged"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {limit === "files" && <TinyFiles />}
        <MapStage pallets={MAP} />
        <Hub
          changes={[
            [TL.write, "writing"],
            [TL.boundary, "idle"],
            [TL.reduce, "fetching"],
            [run, "idle"],
          ]}
        />
        <Gauge k={0} n={1} readAt={TL.read} sizes={info.gauge} />
        <PlanningLights />
        {info.tasks.map((t, k) => (
          <ReduceTask key={`${limit}${k}`} bay={t.bay} pad={t.pad} door={k % 3} size={t.size} skewed={t.skewed} leaveAt={TL.reduce + k * TL.reduceGap} run={run} done={run + t.ms} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <GaugeBoard
          x={BOARD.x}
          y={BOARD.y}
          w={BOARD.w}
          title="WHAT THE GAUGE SEES · WHAT HURTS"
          rows={[
            { label: info.row1, sizes: limit === "files" ? [] : info.gauge, hot: limit === "agg" ? new Set([SKEW.hot]) : undefined, scaleMax: limit === "agg" ? SKEW.hotBytes : undefined, reveal: read },
            limit === "files"
              ? { label: info.row2, sizes: FILES, reveal: read }
              : limit === "agg"
                ? { label: info.row2, sizes: info.gauge, hot: new Set([SKEW.hot]), scaleMax: SKEW.hotBytes, reveal: replan }
                : { label: info.row2, sizes: EVEN, hot: new Set(EVEN.map((_, i) => i)), reveal: replan },
          ]}
          foot={info.foot.map((text) => ({ text }))}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const t = useT();
  const schedule = useSchedule();
  const limit = useChoice();
  const set = useAqe((s) => s.set);
  const text = useTransform(t, (v) => (v < TL.replan ? "reading the gauge" : INFO[limit].answer));
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (next: Limit) => {
    player.reset();
    set({ limit: next });
    player.play();
  };
  const showMe = () => {
    restart("agg");
    schedule(() => restart("udf"), TL.end);
    schedule(() => restart("files"), TL.end * 2);
  };
  return (
    <>
      <MiniOverlay label="AQE's answer" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Limit> label="The problem" value={limit} onChange={restart} options={LIMITS.map((l) => ({ value: l, label: LABEL[l] }))} />
        <ControlButton onClick={() => restart(limit)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const limit = useChoice();
  const info = INFO[limit];
  const facts: Fact[] = [
    { id: "problem", label: "The problem", value: info.problem, sub: "illustrative scene" },
    { id: "where", label: "Where it hurts", value: info.where, sub: limit === "files" ? "before the first shuffle" : "AQE sees it only as bytes" },
    { id: "aqe", label: "AQE changes that fix it", value: 0, sub: info.answer, better: "higher" },
    { id: "fix", label: "What fixes it", value: info.fix, sub: "outside the adaptive pass" },
  ];
  const log = useTimedLog("s7", [
    { at: TL.boundary, line: "⏸ Stage complete: execution pauses, as always" },
    { at: TL.read, line: limit === "files" ? "● Gauge: the scan already ran; the shuffle after it is small" : limit === "agg" ? `▲ Gauge: a hot partition of ${fmtB(SKEW.hotBytes)} (the real run's sizes, as a GROUP BY)` : "● Gauge: even partitions (illustrative)" },
    { at: TL.replan, line: `● The manager looks: ${info.answer}. The plan stays` },
    { at: runAt(TL.reduce, info.tasks.length) + (limit === "files" ? 600 : SLOW), line: limit === "files" ? "▲ The scan cost was paid before AQE could act" : limit === "agg" ? "▲ One task still holds the stage up" : "▲ Every task is slow: the UDF costs seconds, not bytes" },
  ]);
  return <AqePanel n={7} facts={facts} log={log} dataset="Illustrative scenes" />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Can't fix",
  script: {
    duration: TL.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "pause", label: "Pause", at: TL.boundary },
      { id: "read", label: "Gauge read", at: TL.read },
      { id: "look", label: "Re-plan", at: TL.replan },
      { id: "reduce", label: "Reduce", at: TL.reduce },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stage-gauge", "manager-bot", "crate", "pallet", "sorting-hub"]), context: [] },
  realNames: REAL_NAMES[7],
};
