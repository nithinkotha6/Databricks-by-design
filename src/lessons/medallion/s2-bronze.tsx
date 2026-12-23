"use client";

import { motion } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { Crate } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { useSchedule } from "../ledger-room/hooks";
import { DeliveryCart } from "../receiving-docks/parts";
import { DayCrates, Ride, type DayState, type Stop } from "./parts";
import { MedPanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { fileOf, fmt, loadTime, ROWS, TABLES } from "./model";
import { useMedallion } from "./store";
import { BELT_R, CRATE, DAYS, floorCenter, slotCenter, slotCorner, STATIONS } from "./world";

/* Step 2 · Bronze: as delivered, append-only, with source file and load time. */

const ST = STATIONS.bronze;
const DELIVERIES = [8, 9, 10];
const T0 = 500;
const TRIP = 2200;
const END = T0 + 2 * TRIP + 1100 + 450 + 600 + 400;
const DOCK_C = 2.9;
const MAX_RESENDS = 3;
const leave = (k: number) => T0 + k * TRIP;
const arrive = (k: number) => leave(k) + 1100;
const landed = (k: number) => arrive(k) + 450;
const home = (k: number) => landed(k) + 600;
const LANDED = DELIVERIES.map((_, k) => landed(k));

/** Days 1 to 7 are already in bronze; the cart brings 8, 9 and 10. */
const BEFORE: DayState[] = Array.from({ length: DAYS }, (_, i) => (i < DELIVERIES[0] - 1 ? "ok" : "hidden"));

function Delivery({ day, k }: { day: number; k: number }) {
  const [sc, sr] = slotCenter("bronze", day - 1);
  const dropped = usePassed([arrive(k)]) > 0;
  const lane = (at: number, c: number): Stop => ({ at, c, r: BELT_R, h: 0.1 });
  const cart = [lane(leave(k), DOCK_C), lane(arrive(k), sc), lane(landed(k), sc), lane(home(k), DOCK_C)];
  const drop: Stop[] = [
    { at: arrive(k), c: sc, r: BELT_R, h: 0.4 },
    { at: arrive(k) + 225, c: sc, r: (BELT_R + sr) / 2, h: 0.9 },
    { at: landed(k), c: sc, r: sr, h: 0 },
  ];
  return (
    <g>
      <Ride stops={cart} hideAfter>
        <DeliveryCart c={0} r={0} state={dropped ? "unloaded" : "arriving"} load={3} />
      </Ride>
      <Ride stops={drop}>
        <Hoverable info={{ objectId: "crate", factory: `BRONZE · DAY ${day}`, real: `${TABLES.bronze} · ${fileOf(day)}`, description: "One delivery, kept exactly as it arrived", metrics: [`${fmt(ROWS.delivered)} rows (illustrative)`] }}>
          <Crate c={-CRATE / 2} r={-CRATE / 2} layer="bronze" size={CRATE} />
        </Hoverable>
      </Ride>
    </g>
  );
}

/** A copy of D9 the learner sent again: bronze appends it next to the first. */
function Resent({ i }: { i: number }) {
  const [c, r] = slotCorner("bronze", DAYS + i);
  return (
    <motion.g initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: sec(DUR.base), ease: EASE.settle }}>
      <Hoverable info={{ objectId: "crate", factory: "BRONZE · DAY 9 (SENT AGAIN)", real: `${TABLES.bronze} · ${fileOf(9)}`, description: "The same file delivered a second time: bronze keeps both copies", metrics: [`${fmt(ROWS.delivered)} rows (illustrative)`] }}>
        <Crate c={c} r={r} layer="bronze" size={CRATE} />
      </Hoverable>
    </motion.g>
  );
}

function useDelivered() {
  return usePassed(LANDED);
}

function Scene() {
  const resends = useMedallion((s) => s.resends);
  const done = useDelivered();
  const [bc] = floorCenter("bronze");
  const items: PlateItem[] = [
    { id: "floor", at: [bc, 2, 0], dx: -60, dy: -34, factory: ["BRONZE: AS DELIVERED"], technical: [TABLES.bronze, "append-only Delta table"] },
    { id: "csv", at: [5.2, 3, 0.2], dx: -40, dy: -30, factory: ["CSV FROM THE SOURCE"], technical: ["customers.csv", "reference data, as delivered"] },
  ];
  if (resends > 0) {
    const [c, r] = slotCenter("bronze", DAYS + resends - 1);
    items.push({ id: "again", at: [c, r, 0.6], dx: 24, dy: 40, ring: "var(--warning-text)", factory: ["D9 SENT AGAIN", "bronze keeps both copies"], technical: [`${fileOf(9)} again`, "appended, not merged"] });
  } else if (done > 0) {
    const day = DELIVERIES[done - 1];
    const [c, r] = slotCenter("bronze", day - 1);
    items.push({ id: "tag", at: [c, r, 0.6], dx: 24, dy: 56, factory: [`file ${fileOf(day)}`, `loaded ${loadTime(day)}`], technical: [`_metadata.file_name = ${fileOf(day)}`, `load time = ${loadTime(day)}`] });
  }
  return (
    <>
      <World>
        <DayCrates floor="bronze" states={BEFORE} />
        {DELIVERIES.map((d, k) => (
          <Delivery key={d} day={d} k={k} />
        ))}
        {Array.from({ length: resends }, (_, i) => (
          <Resent key={i} i={i} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const resends = useMedallion((s) => s.resends);
  const set = useMedallion((s) => s.set);
  const done = useDelivered();
  const schedule = useSchedule();
  const ready = done >= 2;
  // Reset wipes the step's slice, so a restart sets the count after it.
  const restart = (n: number) => {
    player.reset();
    set({ resends: n });
    player.play();
  };
  const showMe = () => {
    restart(0);
    schedule(() => set({ resends: 1 }), landed(1) + 400);
  };
  return (
    <>
      <MiniOverlay label="Bronze files" value={`${DELIVERIES[0] - 1 + done + resends} files`} />
      <ControlsOverlay>
        <ControlButton onClick={() => set({ resends: resends + 1 })} disabled={!ready || resends >= MAX_RESENDS} title={ready ? undefined : "Wait for D9 to land"}>
          Send D9 again
        </ControlButton>
        <ControlButton onClick={() => restart(0)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const resends = useMedallion((s) => s.resends);
  const done = useDelivered();
  const files = DELIVERIES[0] - 1 + done + resends;
  const facts: Fact[] = [
    { id: "files", label: "Delivery files in bronze", value: files, sub: `${DELIVERIES[0] - 1} already there, ${done} landed now${resends ? `, ${resends} sent again` : ""}` },
    { id: "rows", label: "Rows in bronze", value: `${fmt(files * ROWS.delivered)}`, sub: `${fmt(ROWS.delivered)} per delivery · illustrative` },
    { id: "tags", label: "Tags on every row", value: "File + load time", sub: "where the row came from, and when" },
    { id: "changed", label: "Rows changed or removed", value: 0, sub: "bronze only appends", better: "lower" },
  ];
  return <MedPanel n={2} facts={facts} times={[arrive(0), landed(0), landed(1), landed(2)]} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Bronze",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "d8", label: "D8", at: leave(0) },
      { id: "d9", label: "D9", at: leave(1) },
      { id: "d10", label: "D10", at: leave(2) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["delivery-cart", "crate", "source-depot", "envelope"]), context: [] },
  realNames: REAL_NAMES[2],
};
