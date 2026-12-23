"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BatchTray, TALLY_AT, usePassedEach, useStateAt } from "../conveyor-hall";
import { Board, Provenance, Rec } from "./board";
import { landTimes, ST, winCols } from "./common";
import { filesOf, FROM_REAL, NO_WM, STATE_NO_WM, totals } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 2 · Mechanism — stateful aggregation: the board between batches (the real no-watermark run, update mode); the what-if wipes the board between batches. */

const T = { f0: 600, commit: 2500, wipe: 2900, f1: 3300, end: 6200 } as const;
const EV = filesOf(0, 1);
const LAND = landTimes(EV, { 0: T.f0, 1: T.f1 }, 140);
const DONE = Math.max(...LAND) + 600;
const TRAY: [number, number] = [1.5, 19.8];

function useRun() {
  const keep = useWm((s) => s.keep);
  const flags = usePassedEach(LAND.map((t) => t + 450));
  const [wiped] = usePassedEach([T.wipe]);
  const landed = EV.filter((_, i) => flags[i]);
  const counted = keep || !wiped ? landed : landed.filter((e) => e.file === 1);
  const batch = useStateAt<"b0" | "b1">([[T.f1, "b1"]], "b0");
  return { keep, landed, counted, wiped, batch, byWindow: totals(counted) };
}

function Scene() {
  const { keep, wiped, batch, byWindow } = useRun();
  const tray = useStateAt<"planned" | "processing" | "committed">([[T.f0, "processing"], [T.commit, "committed"], [T.f1, "processing"], [DONE, "committed"]], "planned");
  const items: PlateItem[] = [
    {
      id: "store",
      at: [TALLY_AT[0] + 1.2, TALLY_AT[1], 2.4],
      dx: 30,
      dy: -34,
      ring: !keep && wiped ? "var(--danger-text)" : undefined,
      factory: ["STATE STORE", keep ? "KEPT BETWEEN BATCHES" : wiped ? "WIPED BEFORE B1" : "WIPED EACH BATCH"],
      technical: ["state store", keep ? "saved to the checkpoint each batch" : "what-if: not a real run"],
    },
  ];
  return (
    <>
      <World>
        <Board tally={winCols(byWindow)} tallyState="growing" tallyTitle={`STATE STORE · B${batch === "b0" ? 0 : 1}`} watermark={null} watermarkLabel="WM" late={null} />
        <BatchTray c={TRAY[0]} r={TRAY[1]} h={0.1} n={batch === "b0" ? 0 : 1} state={tray} rows={4} scale={0.8} />
        {EV.map((e, i) => (
          <Rec key={e.tag} e={e} t0={LAND[i]} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Provenance>{`${FROM_REAL}: the no-watermark run, update mode`}</Provenance>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { keep, byWindow } = useRun();
  const set = useWm((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (k: boolean) => {
    player.reset();
    set({ keep: k });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="10:00-10:10 total" value={`${byWindow.get(0) ?? 0} orders`} />
      <ControlsOverlay>
        <ControlSegmented<"keep" | "wipe"> label="What-if · The board" value={keep ? "keep" : "wipe"} onChange={(v) => restart(v === "keep")} options={[{ value: "keep", label: "Kept" }, { value: "wipe", label: "Wiped" }]} />
        <ShowMeLink onClick={() => restart(true)} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { keep, batch, byWindow } = useRun();
  const b = batch === "b0" ? 0 : 1;
  const sent = NO_WM.batches[b].emitted.length;
  const facts: Fact[] = [
    { id: "batch", label: "Batch", value: `B${b}`, sub: `${b === 0 ? 9 : 8} orders in this batch`, live: true },
    { id: "windows", label: "Windows on the board", value: byWindow.size, unit: "windows", sub: keep ? "carried from batch to batch" : "what-if: the board is wiped" },
    { id: "total", label: "10:00-10:10 total", value: byWindow.get(0) ?? 0, unit: "orders", sub: keep ? "7 from B0 + 2 late ones from B1" : "the 7 from B0 are forgotten", better: "higher" },
    keep
      ? { id: "rows", label: "State rows (the engine's count)", value: STATE_NO_WM[b], unit: "rows", sub: `${sent} window rows sent to the sink in B${b}` }
      : { id: "rows", label: "State rows", value: "—", sub: "what-if: not a real run" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[T.f0 + 1500, T.commit + 100, T.f1 + 200, DONE]} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "State store",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "b0", label: "Batch B0", at: T.f0 },
      { id: "saved", label: "Board saved", at: T.commit },
      { id: "b1", label: "Batch B1", at: T.f1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["tally-board", "batch-tray", "record"]), context: [] },
  realNames: REAL_NAMES[2],
};
