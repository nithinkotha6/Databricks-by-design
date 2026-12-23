"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { Slider } from "@/components/ui/Slider";
import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { checkInPath, DELIVERIES, DOORBELL_AT, FileEnvelope, fmtCount, Mover, slotAt, STATIONS, SUPPLIER, usePassedEach } from "../receiving-docks";
import { MODEL, onLane, rowsFor, STOPS_6 } from "./model";
import { PANELS, PREDICTS, REAL_NAMES } from "./panels";
import { CostCard, CRATE_STAGGER, CRATE_TRAVEL, LaneFile, TruckRun } from "./parts";
import { useIngest } from "./store";

/* Step 6 · Predict: which dock for 5 files a day? For 2 million? For a SQL Server table? Answer all three; then each delivery runs through its dock. */

const ST = STATIONS.intake;
/** The story starts after the Predict gate. The release lands 1 ms after it. */
const G = 900;
const T0 = G + 1 + 400;
const TRAVEL = 1500;
const A_FILES = onLane(1, 0, 5);
const B_FILES = Array.from({ length: 18 }, (_, i) => ({ ...DELIVERIES[i % DELIVERIES.length], id: `b${i}`, kind: "normal" as const, lane: 2, slot: i }));
const B_MOVING = 12;
const A_DONE = T0 + 4 * 300 + TRAVEL;
const B_DONE = T0 + (B_MOVING - 1) * 150 + TRAVEL;
const C_ARRIVE = T0 + 3400;
const C_DONE = C_ARRIVE + 200 + CRATE_STAGGER + CRATE_TRAVEL;
const END = 10400;

function Scene() {
  const { released } = useGate("predict");
  const [aDone, bDone, cDone] = usePassedEach([A_DONE, B_DONE, C_DONE]);
  const d1 = DOORBELL_AT(1);
  const d2 = DOORBELL_AT(2);
  const d3 = DOORBELL_AT(3);
  const items: PlateItem[] = [
    ...(!released
      ? [
          { id: "qa", at: [...slotAt(1, 14), 0.7] as [number, number, number], dx: 20, dy: -50, factory: ["A · 5 FILES A DAY"], technical: ["5 files a day", "illustrative"] } satisfies PlateItem,
          { id: "qb", at: [...slotAt(2, 3), 0.7] as [number, number, number], dx: -90, dy: -44, factory: ["B · 2 MILLION FILES A DAY"], technical: ["2,000,000 files a day", "illustrative"] } satisfies PlateItem,
          { id: "qc", at: [(SUPPLIER.c0 + SUPPLIER.c1) / 2, (SUPPLIER.r0 + SUPPLIER.r1) / 2, SUPPLIER.h] as [number, number, number], dx: -30, dy: 70, factory: ["C · A SQL SERVER TABLE"], technical: ["a table in SQL Server", "not files"] } satisfies PlateItem,
        ]
      : []),
    ...(aDone ? [{ id: "aa", at: [d1[0], d1[1], d1[2]] as [number, number, number], dx: 14, dy: -100, ring: "var(--success-text)", factory: ["COPY INTO", "5 FILES A DAY"], technical: ["COPY INTO", "a few files, loaded once"] } satisfies PlateItem] : []),
    ...(bDone ? [{ id: "ab", at: [d2[0], d2[1], d2[2]] as [number, number, number], dx: 14, dy: -81, ring: "var(--success-text)", factory: ["AUTO LOADER", "2 MILLION FILES A DAY"], technical: ["Auto Loader (cloudFiles)", "built for millions of files"] } satisfies PlateItem] : []),
    ...(cDone ? [{ id: "ac", at: [d3[0], d3[1], d3[2]] as [number, number, number], dx: 14, dy: -62, ring: "var(--success-text)", factory: ["SUPPLIER TRUCK", "A SQL SERVER TABLE"], technical: ["Lakeflow Connect managed connector", "reads the database, not files"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {A_FILES.map((f) => (
          <LaneFile key={f.id} f={f} appear={null} checked={false} at={T0 + f.slot * 300} />
        ))}
        {A_FILES.map((f) => (
          <Mover key={`am${f.id}`} path={checkInPath(1, f.slot)} t0={T0 + f.slot * 300} t1={T0 + f.slot * 300 + TRAVEL} showAfter={false}>
            <FileEnvelope scale={0.8} state="checked" hover={false} />
          </Mover>
        ))}
        {B_FILES.map((f, i) => (
          <LaneFile key={f.id} f={f} appear={null} checked={false} at={i < B_MOVING ? T0 + i * 150 : null} />
        ))}
        {B_FILES.slice(0, B_MOVING).map((f, i) => (
          <Mover key={`bm${f.id}`} path={checkInPath(2, f.slot)} t0={T0 + i * 150} t1={T0 + i * 150 + TRAVEL} showAfter={false}>
            <FileEnvelope scale={0.8} state="checked" hover={false} />
          </Mover>
        ))}
        <TruckRun go={T0} arrive={C_ARRIVE} crates={2} small />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const stop = useIngest((s) => s.stop6);
  const set = useIngest((s) => s.set);
  const locked = useIngest((s) => s.locked);
  const again = () => {
    const keep = useIngest.getState();
    player.reset();
    set({ locked: keep.locked, stop6: keep.stop6 });
    player.play();
  };
  const files = STOPS_6[stop];
  return (
    <>
      <MiniOverlay label="Predictions locked" value={`${locked.length} of ${PREDICTS.length}`} />
      {predictLocked && <CostCard title="What if: work per day · modelled" rows={rowsFor(files)} note={`${fmtCount(files)} new files a day, ${MODEL.HISTORY_DAYS} days of history, budget ${fmtCount(MODEL.BUDGET_UNITS)} reads a day. Weights are illustrative.`} />}
      <ControlsOverlay>
        <Slider label="Files per day" value={stop} min={0} max={STOPS_6.length - 1} step={1} onChange={(v) => set({ stop6: v })} format={(v) => fmtCount(STOPS_6[v])} disabled={!predictLocked} />
        <ControlButton onClick={again} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in all three answers first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const locked = useIngest((s) => s.locked);
  const set = useIngest((s) => s.set);
  const [aDone, bDone, cDone] = usePassedEach([A_DONE, B_DONE, C_DONE]);
  const facts: Fact[] = [
    { id: "a", label: "5 files a day", value: aDone ? "COPY INTO" : "—", sub: aDone ? "a small, idempotent file load" : "decide first" },
    { id: "b", label: "2 million files a day", value: bDone ? "Auto Loader" : "—", sub: bDone ? "built for millions of files" : "decide first" },
    { id: "c", label: "A SQL Server table", value: cDone ? "Managed connector" : "—", sub: cDone ? "reads the database, not files" : "decide first" },
    { id: "locked", label: "Predictions locked", value: locked.length, unit: "of 3", sub: "answer all three to run the docks", live: predictLocked && !cDone },
  ];
  const lock = (id: string) => {
    const next = [...useIngest.getState().locked, id];
    set({ locked: next });
    if (next.length === PREDICTS.length) lockPredict();
  };
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      times={[G + 1, T0, A_DONE, C_DONE]}
      action={
        <div className="flex flex-col gap-4">
          {PREDICTS.map((p) => (
            <PredictCard key={p.id} question={p.question} options={p.options} correctId={p.correct} reveal={<InlineMarkdown text={p.reveal} />} onLockIn={() => lock(p.id)} />
          ))}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Which dock?",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: G, gate: "predict" },
      { id: "docks", label: "Docks run", at: T0 },
      { id: "after", label: "After", at: C_DONE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receiving-dock", "checkoff-list", "supplier-truck", "raw-delivery"]), context: [] },
  realNames: REAL_NAMES[6],
};
