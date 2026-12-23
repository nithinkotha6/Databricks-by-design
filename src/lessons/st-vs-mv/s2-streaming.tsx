"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, ST_SQL, usePassedEach } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, RIGHT, RowsCard, SqlCard } from "./cards";
import { ORDER_BATCHES_ROWS, stageOf } from "./data";
import { Live, OrderSlip } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, ST, slipPath } from "./world";

/* Step 2 · Mechanism — streaming tables: each update reads only the rows that are new; update 2 never re-reads orders 1001 to 1003. */

const T = { send: 600, gap: 450, dur: 1100, end: 4200 } as const;
const arrive = (i: number) => T.send + i * T.gap + T.dur;
type Runs = 1 | 2;

/** The batch an update reads (illustrative orders) and what the table held before it. */
function useUpdate() {
  const runs = useSt((s) => s.runs);
  const read = ORDER_BATCHES_ROWS[runs - 1];
  const before = runs === 2 ? stageOf(0).st : [];
  return { runs, read, before };
}

function Scene() {
  const { runs, read, before } = useUpdate();
  const arrived = usePassedEach(read.map((_, i) => arrive(i)));
  const n = arrived.filter(Boolean).length;
  const rows = [...before, ...read.slice(0, n)];
  const items: PlateItem[] = [
    { id: "hopper", at: AT.hopper, dx: -200, dy: -56, factory: ["INTAKE HOPPER", "TAKES EACH ROW ONCE"], technical: ["STREAM(contoso.silver.orders)", "reads only new rows"] },
    { id: "orders", at: AT.orders, dx: -150, dy: 84, factory: ["ORDERS", "ONLY EVER APPENDED TO"], technical: ["contoso.silver.orders", "append-only source"] },
    { id: "st", at: AT.stBay, dx: 40, dy: -52, factory: ["STREAMING TABLE", "ROWS ADDED, NEVER REVISED"], technical: ["Streaming table", "append flow"] },
  ];
  return (
    <>
      <World>
        <Live hopper={n < read.length ? "filling" : "idle"}>
          {read.map((r, i) => (
            <Mover key={`${runs}-${r.order_id}`} path={slipPath(0)} t0={T.send + i * T.gap} t1={arrive(i)} showAfter={false}>
              <OrderSlip id={r.order_id} />
            </Mover>
          ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RowsCard
          x={LEFT.x}
          w={LEFT.w}
          title={`STREAMING TABLE · UPDATE ${runs}`}
          sub="contoso.silver.orders_enriched_st"
          rows={rows}
          fresh={read.slice(0, n).map((r) => r.order_id)}
          foot={[
            { text: `update ${runs} read ${n} new row${n === 1 ? "" : "s"}${runs === 2 ? ", not the 3 before" : ""}`, tone: "ok" },
            { text: "✓ no row is read twice", tone: n === read.length ? "ok" : "muted" },
          ]}
        />
        <SqlCard x={RIGHT.x} w={RIGHT.w} title="THE DEFINITION" sql={ST_SQL} foot={[{ text: "STREAM(…) reads the source as a stream", tone: "muted" }]} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { runs, read } = useUpdate();
  const set = useSt((s) => s.set);
  const restart = (next: Runs) => {
    player.reset();
    set({ runs: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows read this update" value={String(read.length)} />
      <ControlsOverlay>
        <ControlSegmented<"1" | "2"> label="Run update" value={String(runs) as "1" | "2"} onChange={(v) => restart(v === "1" ? 1 : 2)} options={[{ value: "1", label: "Update 1" }, { value: "2", label: "Update 2" }]} />
        <ControlButton onClick={() => restart(runs)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { runs, read, before } = useUpdate();
  const facts: Fact[] = [
    { id: "read", label: "Rows read this update", value: read.length, sub: runs === 1 ? "orders 1001 to 1003" : "orders 1004 and 1005" },
    { id: "total", label: "Rows in the table", value: before.length + read.length, sub: "added, never revised" },
    { id: "twice", label: "Rows read twice", value: 0, sub: "a row already in is not read again" },
    { id: "src", label: "Source", value: "Append-only", sub: "changed or deleted source rows: use AUTO CDC" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[T.send, arrive(0), arrive(read.length - 1)]} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Streaming table",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "read", label: "Read", at: T.send },
      { id: "once", label: "Once", at: arrive(1) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["intake-hopper", "table-bay", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[2],
};
