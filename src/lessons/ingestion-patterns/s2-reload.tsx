"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { checkInPath, DOORBELL_AT, FileEnvelope, fmtCount, fmtUnits, Mover, slotAt, SLOTS_PER_LANE, STATIONS } from "../receiving-docks";
import { budgetShare, fmtShare, HISTORY_STOPS, LANE_FILES, RELOAD_FILES_PER_DAY, reloadUnits, type DockRow } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { CostCard } from "./parts";
import { useIngest } from "./store";

/* Step 2 · Break it: full reloads. The run re-reads the whole yard, so its cost grows with history (modelled). */

const ST = STATIONS.doors;
const START = 600;
const STAGGER = 140;
const TRAVEL = 1600;
const END = 5600;

function Scene() {
  const hist = useIngest((s) => s.hist);
  const days = HISTORY_STOPS[hist];
  const n = LANE_FILES[hist];
  const base = SLOTS_PER_LANE - n;
  const units = reloadUnits(days);
  const behind = budgetShare(units) > 1;
  const files = Array.from({ length: n }, (_, i) => i);
  const door = DOORBELL_AT(0);
  const items: PlateItem[] = [
    { id: "old", at: [...slotAt(0, base + 1), 0.5], dx: -30, dy: -44, factory: ["LOADED BEFORE", "READ AGAIN ANYWAY"], technical: ["Files loaded on earlier days", "re-read by every run"] },
    { id: "new", at: [...slotAt(0, SLOTS_PER_LANE - 1), 0.5], dx: -170, dy: 50, factory: ["TODAY'S FILES"], technical: [`${fmtCount(RELOAD_FILES_PER_DAY)} new files a day`, "illustrative"] },
    {
      id: "door",
      at: [door[0], door[1], door[2]],
      dx: 14,
      dy: -52,
      ring: behind ? "var(--danger-text)" : undefined,
      factory: ["RELOAD EVERYTHING", `${fmtUnits(units)} FILE READS`],
      technical: ["Full reload (overwrite)", `${fmtUnits(units)} file reads · modelled`],
    },
  ];
  return (
    <>
      <World>
        {files.map((i) => {
          const [c, r] = slotAt(0, base + i);
          return <FileEnvelope key={`s${i}`} c={c} r={r} state={i < n - 1 ? "checked" : "waiting"} name={i === n - 1 ? "orders_20261204_0001.parquet" : undefined} />;
        })}
        {files.map((i) => (
          <Mover key={`m${i}-${n}`} path={checkInPath(0, base + i)} t0={START + i * STAGGER} t1={START + i * STAGGER + TRAVEL} showAfter={false}>
            <FileEnvelope scale={0.8} state={i < n - 1 ? "checked" : "waiting"} hover={false} />
          </Mover>
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const rowOf = (days: number): DockRow => {
  const units = reloadUnits(days);
  const ratio = budgetShare(units);
  return { id: "reload", label: "RELOAD EVERYTHING", units, ratio, keepsUp: ratio <= 1, applies: true };
};

function Overlays() {
  const { player } = useSim();
  const hist = useIngest((s) => s.hist);
  const set = useIngest((s) => s.set);
  const days = HISTORY_STOPS[hist];
  const row = rowOf(days);
  const restart = (h: number) => {
    player.reset();
    set({ hist: h });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Reads per run (modelled)" value={`${fmtUnits(row.units)} · ${fmtShare(row.ratio)} of budget`} />
      <CostCard title="Work per day · modelled" rows={[row]} note={`Assumes ${fmtCount(RELOAD_FILES_PER_DAY)} new files a day and a budget of 20M file reads a day (illustrative).`} />
      <ControlsOverlay>
        <Slider label="Days of history" value={hist} min={0} max={HISTORY_STOPS.length - 1} step={1} onChange={restart} format={(v) => `${HISTORY_STOPS[v]} ${HISTORY_STOPS[v] === 1 ? "day" : "days"}`} />
        <ControlButton onClick={() => restart(hist)}>Run again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const hist = useIngest((s) => s.hist);
  const days = HISTORY_STOPS[hist];
  const row = rowOf(days);
  const old = RELOAD_FILES_PER_DAY * (days - 1);
  const facts: Fact[] = [
    { id: "days", label: "Days of history", value: days, unit: days === 1 ? "day" : "days", sub: "files already in the yard" },
    { id: "new", label: "New files today", value: fmtCount(RELOAD_FILES_PER_DAY), sub: "illustrative: what the run needs" },
    { id: "reread", label: "Already loaded, read again", value: fmtCount(old), unit: "files", sub: "modelled: the waste in every run", better: "lower" },
    { id: "cost", label: "Reads per run (modelled)", value: fmtUnits(row.units), sub: row.keepsUp ? `${fmtShare(row.ratio)} of the day's budget` : `BEHIND: ${fmtShare(row.ratio)} of the day's budget`, better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[START, START + 2 * STAGGER, END - 600]} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Reload everything",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "yard", label: "The whole yard", at: 0 },
      { id: "reread", label: "Re-read", at: START },
      { id: "cost", label: "The bill", at: END - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["landing-lot", "raw-delivery", "receiving-dock", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[2],
};
