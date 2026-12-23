"use client";

import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { Glide, Reader, type ReaderId } from "./parts";
import { learnerEvent, MedPanel } from "./panel";
import { REAL_NAMES } from "./panels";
import { useMedallion } from "./store";
import { floorCenter, READ_AT, STATIONS, type FloorId } from "./world";

/* Step 1 · Setup: why not one big table? */

const ST = STATIONS.overview;
const T = { cfo: 500, sci: 1200, aud: 1900, end: 2600 } as const;

/** Around the pile (north of it) while it is one table; in front of their own floor once split. */
const AROUND = { aud: [13.2, 3.2], sci: [15.5, 3.2], cfo: [17.8, 3.2] } as const;
const READERS: ReaderId[] = ["aud", "sci", "cfo"];

type Layout = "one" | "three";

const NEEDS: Record<ReaderId, { factory: string; technical: string[] }> = {
  cfo: { factory: "WANTS CLEAN TOTALS", technical: ["Dashboard", "needs trusted aggregates"] },
  sci: { factory: "WANTS TIDY DETAIL", technical: ["Model training", "needs clean, detailed rows"] },
  aud: { factory: "WANTS THE ORIGINALS", technical: ["Audit", "needs unchanged raw records"] },
};

const FLOOR_PLATE: Record<FloorId, { factory: string; technical: string[] }> = {
  bronze: { factory: "RAW, AS DELIVERED", technical: ["contoso.bronze.orders", "raw, append-only"] },
  silver: { factory: "CLEANED AND TRUSTED", technical: ["contoso.silver.orders", "typed, deduplicated"] },
  gold: { factory: "READY FOR THE BUSINESS", technical: ["contoso.gold.revenue", "aggregates, star schemas"] },
};

function Scene() {
  const split = useMedallion((s) => s.split);
  const seen = usePassed([T.cfo, T.sci, T.aud]);
  const where = (who: ReaderId) => (split ? READ_AT[who] : AROUND[who]);
  const items: PlateItem[] = split
    ? (["bronze", "silver", "gold"] as FloorId[]).map((id) => {
        const [c] = floorCenter(id);
        return { id, at: [c, 2, 0] as const, dx: -50, dy: -34, factory: [FLOOR_PLATE[id].factory], technical: FLOOR_PLATE[id].technical };
      })
    : READERS.map((who, i) => ({ id: who, at: [AROUND[who][0], AROUND[who][1], 1] as const, dx: -40, dy: -50 - (i % 2) * 40, factory: [NEEDS[who].factory], technical: NEEDS[who].technical }));
  const order = ["cfo", "sci", "aud"];
  return (
    <>
      <World>
        {READERS.map((who) => {
          const [c, r] = where(who);
          return (
            <Glide key={who} c={c} r={r}>
              <Reader who={who} />
            </Glide>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => split || order.indexOf(p.id) < seen} />
    </>
  );
}

function Overlays() {
  const split = useMedallion((s) => s.split);
  const set = useMedallion((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ split: false });
    schedule(() => set({ split: true }), 1500);
  };
  return (
    <>
      <MiniOverlay label="Tables" value={split ? "3 floors" : "1 big table"} />
      <ControlsOverlay>
        <ControlSegmented<Layout>
          label="Layout"
          value={split ? "three" : "one"}
          onChange={(v) => set({ split: v === "three" })}
          options={[
            { value: "one", label: "One table" },
            { value: "three", label: "Three floors" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const split = useMedallion((s) => s.split);
  const facts: Fact[] = [
    { id: "tables", label: "Tables", value: split ? 3 : 1, sub: split ? "bronze · silver · gold" : "everything in one pile" },
    { id: "readers", label: "Readers", value: 3, sub: "CFO · data scientist · auditor" },
    { id: "originals", label: "Original records", value: split ? "Kept in bronze" : "Lost once cleaned", sub: "what the auditor needs" },
    { id: "blast", label: "A bad edit hurts", value: split ? "One floor, then replay" : "Every reader at once", sub: split ? "the floors below are untouched" : "one table, one copy" },
  ];
  return <MedPanel n={1} facts={facts} times={[T.cfo, T.aud]} extra={split ? [learnerEvent("split", "success", "Split into bronze, silver and gold")] : []} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Medallion",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "cfo", label: "CFO", at: T.cfo },
      { id: "sci", label: "Scientist", at: T.sci },
      { id: "aud", label: "Auditor", at: T.aud },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "crate", "reader-bot", "source-depot"]), context: [] },
  realNames: REAL_NAMES[1],
};
