"use client";

import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, keyOf, slotOfKey, TARGET_N1, usePassedEach } from "../change-desk";
import { cardPlate, deskPlate, binPlate, S, ST } from "./shared";
import { PANELS, REAL_NAMES, STEP3_AFTER } from "./panels";
import { cardsAt, RunCards, RunDesk, RunSlips } from "./parts";
import { layout, NORMAL, RULES, type Timing } from "./run";
import { useAuto, type Desk3, type First3 } from "./store";

/* Step 3 · Predict — seq 7 (shipped) is filed, then a late slip with seq 5 (packed) arrives: what does order #4 say? */

const P = 1800;
const TM: Timing = { ...NORMAL, start: P + 300, waveGap: 1300 };
const WAVES: Record<First3, string[][]> = { seven: [["s7"], ["s5"]], five: [["s5"], ["s7"]] };
const CORRECT = "1";
const K4 = keyOf(4);
const [C4, R4] = cardSlot(slotOfKey(K4));
const CENTER = project(ST, C4, R4, 0.55);
const END = layout(TARGET_N1, WAVES.seven.map((w) => S(...w)), RULES.auto, TM).end;

function useRun() {
  const desk = useAuto((s) => s.desk3);
  const first = useAuto((s) => s.first3);
  const lay = layout(TARGET_N1, WAVES[first].map((w) => S(...w)), desk === "auto" ? RULES.auto : RULES.plain, TM);
  return { desk, first, lay };
}

function Scene() {
  const { desk, lay } = useRun();
  const { waiting } = useGate("predict");
  const filed = usePassedEach(lay.items.map((i) => i.done));
  const landed = usePassedEach(lay.items.map((i) => i.landed));
  const late = lay.items.findIndex((i) => i.stale);
  const k4 = cardsAt(lay, filed).get(K4);
  const items: PlateItem[] = [
    desk === "auto" ? deskPlate("auto") : { ...deskPlate("merge"), factory: ["PLAIN MERGE DESK", "NO SEQUENCE GUARD"], technical: ["MERGE … WHEN MATCHED THEN UPDATE", "no s.seq > t.last_seq"] },
    cardPlate("k4", K4, [`ORDER #4 · ${(k4?.row.status ?? "pending").toUpperCase()}`], [`order_id #04 · seq ${k4?.row.last_seq ?? 0}`], { dx: 30, dy: 14 }),
    ...(late >= 0 && landed[late] && !filed[late] ? [binPlate(["SEQ 5 IS OLDER THAN THE CARD'S 7"], ["amber seq: lower than the card's"], "amber")] : []),
    ...(late >= 0 && filed[late] && desk === "auto" ? [binPlate(["LATE SLIP DROPPED"], ["older than the current version"], "dropped")] : []),
    ...(late >= 0 && filed[late] && desk === "plain" ? [cardPlate("overwritten", K4, ["OLDER SLIP OVERWROTE THE CARD"], ["no guard: last arrival wins"], { ring: "var(--danger-text)", dx: -270, dy: 70 })] : []),
  ];
  return (
    <>
      <World>
        <RunDesk lay={lay} desk={desk === "auto" ? "auto" : "merge"} />
        <RunCards lay={lay} />
        <RunSlips lay={lay} desk={desk === "auto" ? "auto" : "merge"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the card in question, which holds a slow pulse */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s3-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={CENTER[0]} cy={CENTER[1]} rx={46} ry={36} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s3-veil)" />
          <motion.ellipse cx={CENTER[0]} cy={CENTER[1]} rx={46} ry={36} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { desk, first, lay } = useRun();
  const set = useAuto((s) => s.set);
  const filed = usePassedEach(lay.items.map((i) => i.done));
  const k4 = cardsAt(lay, filed).get(K4);
  // Reset wipes the step's slice, so the choices are set after it; a locked-in answer stays locked.
  const rerun = (patch: { desk3?: Desk3; first3?: First3 }) => {
    player.reset();
    set({ desk3: desk, first3: first, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Order #4" value={k4 ? `${k4.row.status} · seq ${k4.row.last_seq}` : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <>
            <ControlSegmented<Desk3>
              label="What-if · Desk"
              value={desk}
              onChange={(v) => rerun({ desk3: v })}
              options={[
                { value: "auto", label: "AUTO CDC" },
                { value: "plain", label: "Plain MERGE" },
              ]}
            />
            <ControlSegmented<First3>
              label="What-if · Arrives first"
              value={first}
              onChange={(v) => rerun({ first3: v })}
              options={[
                { value: "seven", label: "seq 7" },
                { value: "five", label: "seq 5" },
              ]}
            />
          </>
        )}
        <ControlButton onClick={() => rerun({})} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { desk, lay } = useRun();
  const p = predictOf(PANELS[3]);
  const reveal = PANELS[3].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const filed = usePassedEach(lay.items.map((i) => i.done));
  const k4 = cardsAt(lay, filed).get(K4);
  const started = filed.some(Boolean);
  const dropped = lay.items.filter((i, n) => filed[n] && i.outcome === "stale").length;
  const facts: Fact[] = [
    { id: "desk", label: "Desk", value: desk === "auto" ? "AUTO CDC" : "Plain MERGE", sub: desk === "auto" ? "SCD Type 1, SEQUENCE BY seq" : "no sequence guard" },
    { id: "card", label: "Order #4 now", value: k4?.row.status ?? "pending", sub: "illustrative row" },
    { id: "seq", label: "Last seq applied", value: started ? k4?.row.last_seq ?? 0 : "—", sub: "kept for each key" },
    { id: "dropped", label: "Slips dropped as older", value: started ? dropped : "—", sub: "SCD Type 1 drops a change older than the current version", better: "higher" },
  ];
  const first = lay.items[0].slip;
  const log = useTimedLog("s3", [
    { at: P + 1, line: "● Order #4 is pending" },
    { at: lay.items[0].landed, line: `● Seq ${first.seq} arrives` },
    { at: lay.items[0].done, line: `✓ Seq ${first.seq} is filed: #4 is ${first.image.status}` },
    { at: lay.items[1].landed, line: `▲ Seq ${lay.items[1].slip.seq} arrives in the next batch` },
    { at: lay.items[1].done, line: lay.items[1].stale ? (desk === "auto" ? "✓ Seq 5 is older than the card's 7: dropped" : "✕ A plain MERGE overwrites #4 with the older slip") : "✓ Seq 7 is newer: #4 is shipped" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={3}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP3_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step3: StepDef = {
  station: ST,
  zone: "Predict",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "first", label: "First batch", at: P + 1 },
      { id: "late", label: "Next batch", at: layout(TARGET_N1, WAVES.seven.map((w) => S(...w)), RULES.auto, TM).waves[1].landed - 1500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["auto-change-desk", "change-slip", "record"]), context: [] },
  realNames: REAL_NAMES[3],
};
