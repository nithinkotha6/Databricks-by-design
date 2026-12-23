"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtInt } from "../ledger-room/artifacts";
import { fmtSize, ORDERS_BYTES, ORDERS_FILES, ORDERS_ROWS, palletSize, SLOTS, SMALL_STOPS, WORKERS, CORES } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Trip } from "./parts";
import { useJoins } from "./store";
import { beltX, ORDERS_R, PRODUCTS_AT, PRODUCTS_BELT, PRODUCTS_R, ST, bayCenter } from "./world";
import type { LanePath } from "../spark-floor";

/* Step 1 · Setup — two lines of goods: the big orders line and the small products line. */

const T = { in0: 300, gap: 120, dur: 1900, end: 3800 } as const;

const ordersPath = (i: number): LanePath => [[Math.max(1.5, beltX(i) - 4.2), ORDERS_R], [beltX(i), ORDERS_R]];
const productsPath: LanePath = [[PRODUCTS_BELT.c0 + 0.5, PRODUCTS_R], PRODUCTS_AT];

function useSizes() {
  const smallIdx = useJoins((s) => s.smallIdx);
  return { smallIdx, small: SMALL_STOPS[smallIdx] };
}

function Scene() {
  const { small } = useSizes();
  const cluster = bayCenter(2);
  const items: PlateItem[] = [
    { id: "orders", at: [5.2, ORDERS_R, 0.2], dx: -30, dy: -34, factory: ["ORDERS LINE", fmtSize(ORDERS_BYTES)], technical: ["contoso.silver.orders", `${ORDERS_FILES} files · ${fmtInt(ORDERS_ROWS)} rows`] },
    { id: "products", at: [7.2, PRODUCTS_R, 0.2], dx: 24, dy: -34, factory: ["PRODUCTS LINE", `${fmtSize(small)} · ILLUSTRATIVE`], technical: ["products", `${fmtSize(small)} · illustrative`] },
    { id: "cluster", at: [cluster[0], cluster[1], 0.8], dx: 20, dy: -44, factory: ["4 WORKSTATIONS", `${SLOTS} SLOTS`], technical: [`${WORKERS} executors`, `${WORKERS} × ${CORES} cores`] },
  ];
  return (
    <>
      <World>
        {Array.from({ length: 8 }, (_, i) => (
          <Trip key={i} path={ordersPath(i)} t0={T.in0 + i * T.gap} t1={T.in0 + i * T.gap + T.dur} size="large" scale={0.6} />
        ))}
        <Trip key={`p${small}`} path={productsPath} t0={T.in0} t1={T.in0 + T.dur} size={palletSize(small)} scale={0.7} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { smallIdx, small } = useSizes();
  const set = useJoins((s) => s.set);
  const ratio = Math.max(1, Math.round(ORDERS_BYTES / small));
  return (
    <>
      <MiniOverlay label="Orders ÷ products" value={`${fmtInt(ratio)}×`} />
      <ControlsOverlay>
        <Slider label="Products size" value={smallIdx} min={0} max={SMALL_STOPS.length - 1} step={1} onChange={(i) => set({ smallIdx: i })} format={(i) => fmtSize(SMALL_STOPS[i])} />
        <ControlButton onClick={() => player.replay()}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { small } = useSizes();
  const ratio = Math.max(1, Math.round(ORDERS_BYTES / small));
  const facts: Fact[] = [
    { id: "orders", label: "Orders (real table)", value: fmtSize(ORDERS_BYTES), sub: `${ORDERS_FILES} files · ${fmtInt(ORDERS_ROWS)} rows` },
    { id: "products", label: "Products (illustrative)", value: fmtSize(small), sub: "a small dimension table" },
    { id: "ratio", label: "Orders ÷ products", value: `${fmtInt(ratio)}×`, sub: "the ratio decides what follows" },
    { id: "cluster", label: "Cluster", value: SLOTS, unit: "task slots", sub: `${WORKERS} workers × ${CORES} cores` },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, 1200, T.end]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Two lines",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "lines", label: "Two lines", at: 0 },
      { id: "arrive", label: "Loaded", at: T.in0 + T.dur },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "pallet", "workstation", "control-booth"]), context: [] },
  realNames: REAL_NAMES[1],
};
