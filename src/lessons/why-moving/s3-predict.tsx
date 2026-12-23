"use client";

import { motion } from "framer-motion";
import { useAfter, useSim } from "@/sim/context";
import { useAlong } from "@/sim/path";
import { Bot } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { CEILING, DEFAULT_LOAD, fmt, HOURS, simulate } from "../migration/peak";
import { at, QUEUE, S, STATIONS } from "../migration/world";
import { PANELS, REAL_NAMES } from "./panels";

/* Step 3 · Predict — 6:30 a.m., the pool is full, and the team needs more compute for ninety minutes. */

const ST = STATIONS.synapse;
/** The story starts after the Predict gate, so the learner answers while the queue stands still. */
const P = 900;
const T = { walk0: P + 300, walk1: P + 1900, answer: P + 2000, end: P + 3200 } as const;
const CORRECT = "1";
const NOW = simulate(DEFAULT_LOAD)[HOURS.indexOf(6.5)];
const HOME = at("synapse", 4.8, 6.6);
const DOOR = at("synapse", 6.4, 4.45);

/** The operations lead walks to the pool to ask for a bigger size, and finds there is none. */
function Ops() {
  const { x, y } = useAlong([HOME, DOOR], T.walk0, T.walk1);
  return (
    <motion.g style={{ x, y }}>
      <Bot c={0} r={0} kind="reader" light="amber" />
    </motion.g>
  );
}

function Scene() {
  const answered = useAfter(T.answer);
  const items: PlateItem[] = [
    {
      id: "pool",
      at: at("synapse", 6.1, S.pool.v0, S.pool.h),
      dx: -70,
      dy: -36,
      ring: "var(--danger-text)",
      factory: answered ? ["LARGEST SIZE ALREADY", `${fmt(CEILING)} DWU`] : ["SEALED WAREHOUSE · FULL", `${fmt(CEILING)} DWU`],
      technical: answered ? ["Dedicated SQL pool", "DW30000c: no larger size exists"] : ["Dedicated SQL pool", "demand above 30,000 DWU"],
    },
    { id: "queue", at: at("synapse", QUEUE[2][0], QUEUE[2][1], 1.1), dx: 38, dy: 6, ring: "var(--danger-text)", factory: [`${NOW.wait} MIN WAIT`], technical: ["Power BI queued", "06:30"] },
    { id: "ops", at: HOME, dx: -20, dy: 40, factory: ["OPERATIONS LEAD", answered ? "NO BIGGER SIZE" : "NEEDS MORE COMPUTE"], technical: ["Scale request", answered ? "refused: already at the maximum" : "for the 04:00–08:00 window"] },
  ];
  return (
    <>
      <World>
        <Ops />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  return (
    <>
      <MiniOverlay label="Power BI wait" value={`${NOW.wait} min`} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict } = useLessonRuntime();
  const p = predictOf(PANELS[3]);
  const answered = useAfter(T.answer);
  const facts: Fact[] = [
    { id: "time", label: "Time", value: "06:30", sub: "inside the peak window" },
    { id: "demand", label: "Demand", value: fmt(NOW.demand), unit: "DWU", sub: "illustrative: ETL plus Power BI" },
    { id: "size", label: "Pool size", value: fmt(CEILING), unit: "DWU", sub: "already the largest" },
    { id: "bigger", label: "Larger size available", value: answered ? "None" : "—", sub: answered ? "DW30000c is the top size" : "after you answer", live: !answered },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={3}
      facts={facts}
      times={[T.walk0, T.answer]}
      action={<PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={p.reveal} onLockIn={lockPredict} />}
    />
  );
}

export const step3: StepDef = {
  station: ST,
  zone: "Synapse",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "6:30 a.m.", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "ask", label: "The request", at: T.walk0 },
      { id: "answer", label: "Answer", at: T.answer },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "reader-bot", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[3],
};
