"use client";

import { useTransform } from "framer-motion";
import { useSim, usePassed, useT } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, usePassedEach } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, RIGHT, RowsCard } from "./cards";
import { stageOf } from "./data";
import { Live, OrderSlip, Structure } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { AT, ST, slipPath } from "./world";

/* Step 1 · Setup — the lot builds itself; three orders ride both belts; both stations end with the same rows. */

const T = { build0: 300, build1: 2600, send: 3000, gap: 450, dur: 1100, end: 6200 } as const;
const arrive = (i: number) => T.send + i * T.gap + T.dur;
const ROWS = stageOf(0).st;

function Scene() {
  const t = useT();
  const build = useTransform(t, [T.build0, T.build1], [0, 1], { clamp: true });
  const arrived = usePassedEach(ROWS.map((_, i) => arrive(i)));
  const built = usePassed([T.build1]) > 0;
  const n = arrived.filter(Boolean).length;
  const items: PlateItem[] = [
    { id: "st", at: AT.stBay, dx: -190, dy: -52, factory: ["STREAMING TABLE", "TAKES EACH ROW ONCE"], technical: ["Streaming table", "each input row processed once"] },
    { id: "mv", at: AT.mvBay, dx: 30, dy: 62, factory: ["MATERIALIZED VIEW", "MATCHES ITS INPUTS NOW"], technical: ["Materialized view", "result = the query over current inputs"] },
    { id: "orders", at: AT.orders, dx: -150, dy: 84, factory: ["ORDERS", "BOTH STATIONS READ IT"], technical: ["contoso.silver.orders", "shared input"] },
    { id: "dim", at: AT.dim, dx: 6, dy: -40, factory: ["CUSTOMERS", "BOTH LOOK IT UP"], technical: ["contoso.silver.customers", "dimension table"] },
  ];
  return (
    <>
      <World>
        <Structure build={build} />
        <Live build={build} hopper={n > 0 && n < ROWS.length ? "filling" : "idle"}>
          {ROWS.map((r, i) => (
            <g key={r.order_id}>
              <Mover path={slipPath(0)} t0={T.send + i * T.gap} t1={arrive(i)} showAfter={false}>
                <OrderSlip id={r.order_id} />
              </Mover>
              <Mover path={slipPath(1)} t0={T.send + i * T.gap} t1={arrive(i)} showAfter={false}>
                <OrderSlip id={r.order_id} />
              </Mover>
            </g>
          ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} show={() => built} />
      <Screen>
        <RowsCard x={LEFT.x} w={LEFT.w} title="STREAMING TABLE · SILVER" sub="contoso.silver.orders_enriched_st" rows={ROWS.slice(0, n)} foot={[{ text: n ? `✓ ${n} of ${ROWS.length} rows joined, once each` : "waiting for the first order", tone: n ? "ok" : "muted" }]} />
        <RowsCard x={RIGHT.x} w={RIGHT.w} title="MATERIALIZED VIEW · GOLD" sub="contoso.gold.orders_enriched_mv" rows={ROWS.slice(0, n)} foot={[{ text: n === ROWS.length ? "✓ result = the query over today's inputs" : "refreshing from the inputs", tone: n === ROWS.length ? "ok" : "muted" }]} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  return (
    <>
      <MiniOverlay label="Stations" value="2 · same input" />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            player.reset();
            player.play();
          }}
        >
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = usePassed([arrive(ROWS.length - 1)]) > 0;
  const facts: Fact[] = [
    { id: "same", label: "Rows today", value: done ? `${ROWS.length} and ${ROWS.length}` : "—", sub: "the two stations agree (illustrative orders)" },
    { id: "st", label: "Streaming table", value: "Once", sub: "each input row is processed one time" },
    { id: "mv", label: "Materialized view", value: "Current", sub: "results match the inputs as they are now" },
    { id: "src", label: "Both read", value: "orders + customers", sub: "contoso.silver.orders, contoso.silver.customers" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.build1, T.send + T.dur, arrive(ROWS.length - 1)]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Two stations",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "build", label: "Build", at: T.build0 },
      { id: "feed", label: "Feed", at: T.send },
      { id: "same", label: "Same rows", at: arrive(ROWS.length - 1) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "intake-hopper", "display-case", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[1],
};
