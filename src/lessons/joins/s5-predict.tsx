"use client";

import { motion, useTransform } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim, useT } from "@/sim/context";
import { project } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GB, MB, SortingHub, TB, usePassedEach } from "../spark-floor";
import { B, BroadcastRun, copyDone, ORDER_PALLETS, S, SHUFFLE_BYTES, ShuffleRun } from "./choreo";
import { fmtSize, network, NODE, pick, SIZE_CAP, THRESHOLD } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { TrayFill, Window } from "./parts";
import { useJoins, type Show } from "./store";
import { HUB_AT, ORDERS_R, SHEET_HOME, ST } from "./world";

/* Step 5 · Predict — 2 TB ⋈ 8 MB? 2 TB ⋈ 300 GB? Two joins, decided by size alone, then run one after the other. */

const BIG = 2 * TB;
const SMALL_A = 8 * MB;
const SMALL_B = 300 * GB;
/** The story starts after the Predict gate, so the learner answers before anything moves. */
const P = 900;
const KA = 0.55;
const KB = 0.5;
const LEN_A = B.end * KA;
const LEN_B = S.end * KB;
const GAP = 400;
const START_B = P + LEN_A + GAP;
const END = START_B + LEN_B + 300;
const CORRECT = "1";

/** Which joins play and when: "both" runs 8 MB then 300 GB; a single case starts at once. */
function useCases() {
  const show = useJoins((s) => s.show);
  const a = show !== "big";
  const b = show !== "small";
  const aT0 = P;
  const bT0 = a ? START_B : P;
  return { show, a, b, aT0, bT0 };
}

function Scene() {
  const { a, b, aT0, bT0 } = useCases();
  const { predictLocked } = useLessonRuntime();
  const { waiting } = useGate("predict");
  const [inB, aVerdict, bVerdict] = usePassedEach([bT0, aT0 + B.out * KA + 1, bT0 + S.write * KB]);
  const showB = b && inB;
  const landedA = Array.from({ length: ORDER_PALLETS }, (_, i) => aT0 + (B.res + i * B.resGap + B.resDur) * KA);
  const landedB = [0, 1, 2, 3].map((q) => bT0 + (S.res0 + q * S.resGap + S.resDur) * KB);
  const items: PlateItem[] = [
    { id: "orders", at: [5.2, ORDERS_R, 0.2], dx: -30, dy: -34, factory: ["ORDERS LINE", "2 TB · ILLUSTRATIVE"], technical: ["orders (illustrative)", "2 TB"] },
    !predictLocked
      ? { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: -34, factory: ["PRODUCTS LINE", "8 MB OR 300 GB"], technical: ["products · illustrative", "8 MB or 300 GB"] }
      : showB
        ? { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: -34, ring: "var(--warning-text)", factory: ["PRODUCTS LINE", "300 GB · OVER 10 MB"], technical: ["products · illustrative", "300 GB > threshold"] }
        : { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: -34, factory: ["PRODUCTS LINE", "8 MB · UNDER 10 MB"], technical: ["products · illustrative", "8 MB ≤ threshold"] },
    ...(a && aVerdict && !showB ? [{ id: "vA", at: SHEET_HOME, dx: 26, dy: -20, ring: "var(--success-text)", factory: ["BROADCAST HASH JOIN"], technical: ["BroadcastHashJoin"] } satisfies PlateItem] : []),
    ...(showB && bVerdict ? [{ id: "vB", at: HUB_AT, dx: 60, dy: 60, ring: "var(--success-text)", factory: ["SORT-MERGE JOIN"], technical: ["SortMergeJoin"] } satisfies PlateItem] : []),
  ];
  const focus = project(ST, 7.5, 6);
  return (
    <>
      <World>
        {a && (
          <Window from={aT0} to={b ? bT0 : Infinity}>
            <SortingHub />
            <TrayFill times={landedA} />
            <BroadcastRun t0={aT0} k={KA} />
          </Window>
        )}
        {b && (
          <Window from={bT0}>
            <TrayFill times={landedB} />
            <ShuffleRun t0={bT0} k={KB} kind="merge" productsSize="huge" />
          </Window>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the two lines in question, which hold a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s5-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={focus[0]} cy={focus[1]} rx={250} ry={130} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s5-veil)" />
          <motion.ellipse cx={focus[0]} cy={focus[1]} rx={250} ry={130} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

/** Network bytes at the playhead: the broadcast's copies, then the shuffle's bytes into the hub. */
function useNetText() {
  const t = useT();
  const { a, b, aT0, bT0 } = useCases();
  const copies = [0, 1, 2, 3].map((i) => aT0 + copyDone(i) * KA);
  const collected = aT0 + B.collected * KA;
  const shuffle = network("sort-merge", BIG, SMALL_B);
  return useTransform(t, (v) => {
    if (v < P) return "—";
    if (b && v >= bT0) return fmtSize(shuffle * Math.min(1, Math.max(0, (v - (bT0 + SHUFFLE_BYTES.from * KB)) / ((SHUFFLE_BYTES.to - SHUFFLE_BYTES.from) * KB))));
    if (a) return fmtSize(SMALL_A * ((v >= collected ? 1 : 0) + copies.filter((c) => v >= c).length));
    return "—";
  });
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { show } = useCases();
  const set = useJoins((s) => s.set);
  const text = useNetText();
  // Reset wipes the step's slice, so set the choice after it; a locked-in answer stays locked.
  const restart = (next: Show) => {
    player.reset();
    set({ show: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Network (modelled)" value={text} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<Show>
            label="What-if · Show"
            value={show}
            onChange={restart}
            options={[
              { value: "both", label: "Both" },
              { value: "small", label: "8 MB" },
              { value: "big", label: "300 GB" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart(show)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { a, b, aT0, bT0 } = useCases();
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((blk) => blk[0] === "reveal")?.[1] ?? "";
  const pa = pick(SMALL_A);
  const pb = pick(SMALL_B);
  const facts: Fact[] = [
    { id: "a", label: "2 TB ⋈ 8 MB", value: predictLocked ? NODE[pa.strategy] : "—", sub: predictLocked ? `${fmtSize(network(pa.strategy, BIG, SMALL_A))} on the network (modelled)` : "after you answer" },
    { id: "b", label: "2 TB ⋈ 300 GB", value: predictLocked ? NODE[pb.strategy] : "—", sub: predictLocked ? `${fmtSize(network(pb.strategy, BIG, SMALL_B))} on the network (modelled)` : "after you answer" },
    { id: "t", label: "Broadcast threshold", value: fmtSize(THRESHOLD), sub: "spark.sql.autoBroadcastJoinThreshold" },
    { id: "cap", label: "A forced 300 GB broadcast", value: `Over the ${fmtSize(SIZE_CAP)} limit`, sub: "it could not run: see step 6" },
  ];
  const log = useTimedLog("s5", [
    { at: a ? P + 1 : undefined, line: `● Join 1: 2 TB ⋈ 8 MB: ${pa.rule}` },
    { at: a ? aT0 + (B.res + ORDER_PALLETS * B.resGap + B.resDur) * KA : undefined, line: `✓ Join 1 planned as ${NODE[pa.strategy]}` },
    { at: b ? bT0 + 1 : undefined, line: `● Join 2: 2 TB ⋈ 300 GB: ${pb.rule}` },
    { at: b ? bT0 + (S.res0 + S.resDur + 3 * S.resGap) * KB : undefined, line: `✓ Join 2 planned as ${NODE[pb.strategy]}` },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />}
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Predict",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "small", label: "2 TB ⋈ 8 MB", at: P + 1 },
      { id: "big", label: "2 TB ⋈ 300 GB", at: START_B },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "reference-sheet", "sorting-hub", "pallet", "result-tray"]), context: [] },
  realNames: REAL_NAMES[5],
};
