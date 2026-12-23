"use client";

import { W } from "@/sim/iso";
import { Belt, Crate, Stack } from "@/sim/primitives/objects";
import { Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Plaque, useMark } from "../security-office/parts";
import { FileEnvelope, SourceDepot } from "../receiving-docks/parts";
import { ViewFrame } from "../pipeline-line/parts";
import { AGGREGATOR, BELT_R, BELTS, DAYS, DEPOT, FLOOR_IDS, FLOORS, machineFoot, MACHINES, REPORT, VIEWS, type BeltId, type FloorId } from "./world";
import { DayCrates, GoldProducts, Machine, ReportBoard, type BarState, type DayState } from "./parts";
import { useMedallion } from "./store";

/*
 * The base world: the lot drawn once under every step (it never remounts), driven by store state only. Each step's scene draws its
 * moving parts on top. A step that draws a floor's crates or the gold products itself is listed in SCENE_DRAWS, so Base skips them.
 */

const SCENE_DRAWS = {
  bronze: (n: number) => n === 2,
  silver: (n: number) => n === 3 || n === 6 || n === 7,
  gold: (n: number) => n === 4 || n === 6 || n === 7,
} as const;

/** The belts that move in a step. */
const RUNNING: Record<number, BeltId[]> = {
  2: ["dock"],
  3: ["b1", "silver"],
  4: ["b2", "gold"],
  6: ["b1", "silver", "b2", "gold"],
  7: ["b1", "silver", "b2", "gold"],
};

export const HEALTHY_DAYS: DayState[] = Array.from({ length: DAYS }, () => "ok");
export const HEALTHY_BARS: BarState[] = Array.from({ length: DAYS }, () => ({ shown: true, bad: false }));

function FloorSign({ id }: { id: FloorId }) {
  const { px } = useMark();
  const f = FLOORS[id];
  const [x, y] = W((f.c0 + f.c1) / 2, f.r1, 0);
  return <Plaque x={x} y={y + px(10)} text={id.toUpperCase()} size={px(8)} />;
}

/** Step 1 before the split: everything in one big raw table. */
function OneTable() {
  const { px } = useMark();
  const [x, y] = W(15.5, 6.2, 2.25);
  return (
    <g>
      <Floor f={{ c0: 3, c1: 28, r0: 2, r1: 9, h: 0 }} tint="raw" stroke="var(--scene-lane)" dash="6 4" />
      <Hoverable info={{ objectId: "table-bay", factory: "ONE BIG TABLE", real: "One table for raw, cleaned and summarised rows", description: "Everyone reads and edits the same pile" }}>
        <g>
          <Crate c={11.4} r={6.4} layer="raw" size={0.8} />
          <Crate c={11.4} r={7.5} layer="raw" size={0.8} />
          <Stack f={{ c0: 13.5, c1: 17.5, r0: 4.8, r1: 7.6, h: 2.25 }} layer="raw" />
          <Crate c={18.7} r={5.2} layer="raw" size={0.8} />
          <Crate c={18.7} r={6.3} layer="raw" size={0.8} />
          <Plaque x={x} y={y - px(12)} text="ONE BIG TABLE" size={px(8)} />
        </g>
      </Hoverable>
    </g>
  );
}

function Floors({ n }: { n: number }) {
  const running = RUNNING[n] ?? [];
  return (
    <g>
      {FLOOR_IDS.map((id) => (
        <Floor key={id} f={FLOORS[id]} tint={id} stroke="var(--scene-lane)" dash="6 4" />
      ))}
      {BELTS.map((b) => (
        <Belt key={b.id} c0={b.c0} c1={b.c1} r={BELT_R} running={running.includes(b.id)} />
      ))}
      {FLOOR_IDS.map((id) => (
        <FloorSign key={id} id={id} />
      ))}
    </g>
  );
}

function Lines({ n }: { n: number }) {
  return (
    <g>
      <FileEnvelope c={5.2} r={3} name="customers.csv" format="csv" label={n === 2} />
      {!SCENE_DRAWS.bronze(n) && <DayCrates floor="bronze" states={HEALTHY_DAYS} />}
      {MACHINES.map((m) => (
        <Machine key={m.id} f={machineFoot(m.c)} label={m.label} {...MACHINE_TEXT[m.id]} />
      ))}
      {!SCENE_DRAWS.silver(n) && <DayCrates floor="silver" states={HEALTHY_DAYS} />}
      <Machine f={AGGREGATOR} label="AGGREGATE" real="Aggregation (group by day and region)" description="Sums silver rows into business totals" />
      {!SCENE_DRAWS.gold(n) && <GoldProducts bars={HEALTHY_BARS} />}
    </g>
  );
}

const MACHINE_TEXT = {
  cast: { real: "Cast types", description: "Converts each column to its proper type" },
  dedupe: { real: "Remove duplicates", description: "Keeps one row for each order" },
  conform: { real: "Conform keys", description: "Gives one customer one ID format everywhere" },
  join: { real: "Join reference data", description: "Adds customer details to each order" },
} as const;

export function Base({ n }: { n: number }) {
  const split = useMedallion((s) => s.split);
  const floors = n !== 1 || split;
  return (
    <g>
      {floors ? <Floors n={n} /> : <OneTable />}
      <SourceDepot f={DEPOT} id="B" name="SOURCE SYSTEMS" />
      {floors && <Lines n={n} />}
      {floors && <ViewFrame f={VIEWS} label="VIEWS" />}
      {floors && !SCENE_DRAWS.gold(n) && <ReportBoard c={REPORT.c} r={REPORT.r} state="ok" />}
    </g>
  );
}
