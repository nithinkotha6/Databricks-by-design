"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { clock, RAIL, usePassedEach, type TallyCol } from "../conveyor-hall";
import { Board, cOf, Provenance, Rec } from "./board";
import { landTimes, ST, winCols } from "./common";
import { dataBatch, eventOf, filesOf, FROM_REAL, totals } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useWm } from "./store";

/* Step 1 · Setup — event time vs processing time: two real batches land on the event-time rail; the tally groups by when it happened or by when it arrived. */

const T = { f0: 500, f1: 3000, gap: 130, end: 5200 } as const;
const EV = filesOf(0, 1);
const LAND = landTimes(EV, { 0: T.f0, 1: T.f1 }, T.gap);
const LATE_ONE = eventOf("#107");
const SETTLED = Math.max(...LAND) + 500;

/** Orders that have landed, and the tally for the learner's grouping. */
function useRun() {
  const mode = useWm((s) => s.clock);
  const flags = usePassedEach(LAND.map((t) => t + 450));
  const landed = EV.filter((_, i) => flags[i]);
  const byEvent = totals(landed);
  const cols: TallyCol[] =
    mode === "event"
      ? winCols(byEvent)
      : [0, 1]
          .map((f) => ({ label: `B${dataBatch(f)}`, count: landed.filter((e) => e.file === f).length }))
          .filter((c) => c.count > 0);
  return { mode, landed, cols, first: byEvent.get(0) ?? 0 };
}

function Scene() {
  const { mode, landed, cols } = useRun();
  const lateLanded = landed.some((e) => e.tag === LATE_ONE.tag);
  const items: PlateItem[] = lateLanded
    ? [
        {
          id: "late",
          at: [cOf(LATE_ONE.min), RAIL.r, 0.3],
          dx: 16,
          dy: -96,
          ring: "var(--warning-text)",
          factory: [`HAPPENED ${clock(LATE_ONE.min)}`, `ARRIVED WITH B${dataBatch(LATE_ONE.file)}`],
          technical: [`order_ts ${clock(LATE_ONE.min)}`, `processing time: batch B${dataBatch(LATE_ONE.file)}`],
        },
      ]
    : [];
  return (
    <>
      <World>
        <Board tally={cols} tallyTitle={mode === "event" ? "TALLY · BY EVENT TIME" : "TALLY · BY ARRIVAL"} watermark={null} watermarkLabel="WM" late={null} />
        {EV.map((e, i) => (
          <Rec key={e.tag} e={e} t0={LAND[i]} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Provenance>{`${FROM_REAL}: real orders, two batches`}</Provenance>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { first } = useRun();
  const mode = useWm((s) => s.clock);
  const set = useWm((s) => s.set);
  return (
    <>
      <MiniOverlay label="Happened 10:00-10:10" value={`${first} orders`} />
      <ControlsOverlay>
        <ControlSegmented<"event" | "arrival"> label="Group the tally by" value={mode} onChange={(v) => set({ clock: v })} options={[{ value: "event", label: "Event time" }, { value: "arrival", label: "Arrival" }]} />
        <ShowMeLink
          onClick={() => {
            player.reset();
            player.play();
          }}
        />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { landed, mode } = useRun();
  const late = landed.filter((e) => e.late).length;
  const facts: Fact[] = [
    { id: "orders", label: "Orders on the rail", value: landed.length, unit: "orders", sub: "of 17 in two batches", live: landed.length < EV.length },
    { id: "late", label: "Late orders", value: late, unit: "orders", sub: "older than orders seen before" },
    { id: "window", label: "Happened 10:00-10:10", value: totals(landed).get(0) ?? 0, unit: "orders", sub: mode === "event" ? "counted by event time" : "arrival grouping would split them" },
    { id: "src", label: "Where from", value: "Real run", sub: "orders in the shape of contoso.silver.orders" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.f0 + 1100, T.f1 + 400, T.f1 + 1100, SETTLED]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Event time",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "b0", label: "Batch B0", at: T.f0 },
      { id: "b2", label: "Batch B2", at: T.f1 },
      { id: "settled", label: "Late ones", at: SETTLED },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["record", "conveyor-belt", "tally-board"]), context: [] },
  realNames: REAL_NAMES[1],
};
