"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Crate } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredCount, AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { crateCorner, GATE_C, intake, Mover, PartitionRoom, Pallet, QUEUE_MAX, STATIONS, ZONES } from "../spark-floor";
import { fmtSize, palletSize, REGIONS, ROOM_FILES, tableRead, TOTAL, type Layout, type Query } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { YardFiles } from "./parts";
import { usePartitions } from "./store";
import { plural } from "../ledger-room/artifacts";

/* Step 7 · Trade-off — Spark partitions are not table partitions: rooms (folders) decide which files are read, pallets decide how the read is split. */

const ST = STATIONS.yard;
const T = { move: 900, step: 45, travel: 1300, end: 4800 } as const;

/** Four region rooms in the yard (an illustrative rewrite of the table: this table has no partition column). */
const ROOMS = [
  { c0: 1.0, c1: 4.2, r0: 7.0, r1: 11.2, h: 0 },
  { c0: 4.7, c1: 7.9, r0: 7.0, r1: 11.2, h: 0 },
  { c0: 1.0, c1: 4.2, r0: 12.2, r1: 16.4, h: 0 },
  { c0: 4.7, c1: 7.9, r0: 12.2, r1: 16.4, h: 0 },
] as const;
const CRATE = 0.8;
const WEST = REGIONS.length - 1;

/** Top-left corner of file f's crate inside its room. */
const roomCrate = (f: number): [number, number] => {
  const room = ROOMS[Math.floor(f / ROOM_FILES)];
  return [room.c0 + 0.25 + (f % ROOM_FILES) * 0.95, room.r0 + 0.9];
};

function Files({ layout, query }: { layout: Layout; query: Query }) {
  if (layout === "flat") return <YardFiles />;
  return (
    <g>
      {REGIONS.map((region, ri) => {
        const pruned = query === "west" && ri !== WEST;
        return (
          <g key={region}>
            <PartitionRoom f={ROOMS[ri]} label={`region=${region}`} state={pruned ? "pruned" : "scanned"} />
            {Array.from({ length: ROOM_FILES }, (_, k) => {
              const [c, r] = roomCrate(ri * ROOM_FILES + k);
              return (
                <Hoverable key={k} info={{ objectId: "crate", factory: "FILE", real: "Parquet data file", description: `In the region=${region} folder`, metrics: [pruned ? "pruned: not read" : "read"] }}>
                  <Crate c={c} r={r} layer="silver" size={CRATE} state={pruned ? "pruned" : "live"} />
                </Hoverable>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

function useRead() {
  const layout = usePartitions((s) => s.layout);
  const query = usePartitions((s) => s.query);
  return { layout, query, read: tableRead(layout, query) };
}

function Scene() {
  const { layout, query, read } = useRead();
  const west = layout === "region" && query === "west";
  const shown = Math.min(QUEUE_MAX, read.parts.length);
  const items: PlateItem[] = [
    {
      id: "yard",
      at: [4.4, 6.8, 0.9],
      dx: -150,
      dy: -28,
      factory: layout === "flat" ? ["YARD", "NO TABLE PARTITIONS"] : ["ROOMS = TABLE", "PARTITIONS (FOLDERS)"],
      technical: layout === "flat" ? ["Delta table", "no partition column"] : ["PARTITIONED BY (region)", "illustrative rewrite"],
    },
    { id: "line", at: [10.1, 4.6, 0.5], dx: -70, dy: -30, factory: [`${read.parts.length} PALLETS`, "= SPARK PARTITIONS"], technical: [`${read.parts.length} Spark partitions`, `cut at ${fmtSize(read.split)}`] },
  ];
  return (
    <>
      <World>
        <Files layout={layout} query={query} />
        {read.parts.slice(0, shown).map((p, q) => {
          const f = (west ? WEST * ROOM_FILES : 0) + p.pieces[0].file;
          const [sc, sr] = layout === "flat" ? crateCorner(f, 0.9) : roomCrate(f);
          const half = layout === "flat" ? 0.45 : CRATE / 2;
          const path = [[sc + half, sr + half] as const, [GATE_C, ZONES.yard.r1 - 0.6] as const, ...intake(0, q).slice(2)];
          return (
            <Mover key={`${layout}-${query}-${q}`} path={path} t0={T.move + q * T.step} t1={T.move + q * T.step + T.travel}>
              <Pallet c={0} r={0} size={palletSize(p.bytes)} scale={0.9} state="queued" hover={{ factory: `PALLET ${q + 1}`, metrics: [fmtSize(p.bytes)] }} />
            </Mover>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>{read.parts.length > QUEUE_MAX && <AnchoredCount station={ST} at={[10.6, 19.9, 0]} count={read.parts.length} dy={14} />}</Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { layout, query, read } = useRead();
  const set = usePartitions((s) => s.set);
  const schedule = useSchedule();
  const run = (l: Layout, q: Query) => {
    player.reset();
    set({ layout: l, query: q });
    player.play();
  };
  const showMe = () => {
    run("region", "all");
    schedule(() => run("region", "west"), 3600);
  };
  return (
    <>
      <MiniOverlay label="Files read" value={`${read.read} of ${read.files}`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="Table layout"
          value={layout}
          onChange={(v) => run(v === "region" ? "region" : "flat", query)}
          options={[
            { value: "flat", label: "No partition" },
            { value: "region", label: "By region" },
          ]}
        />
        <ControlSegmented<string>
          label="Query"
          value={query}
          onChange={(v) => run(layout, v === "west" ? "west" : "all")}
          options={[
            { value: "all", label: "All rows" },
            { value: "west", label: "West only" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { layout, query, read } = useRead();
  const west = layout === "region" && query === "west";
  const facts: Fact[] = [
    { id: "files", label: "Files read", value: `${read.read} of ${read.files}`, sub: west ? "3 folders pruned by region = 'West'" : layout === "region" ? "every folder holds some rows" : "no folder to skip", better: "lower" },
    { id: "bytes", label: "Data read", value: fmtSize(read.bytes), sub: `of ${fmtSize(TOTAL)} in the table`, better: "lower" },
    { id: "parts", label: "Spark partitions", value: read.parts.length, sub: `cut at ${fmtSize(read.split)}, from what is read` },
    { id: "rooms", label: "Table partitions", value: layout === "region" ? `${west ? 1 : REGIONS.length} of ${REGIONS.length} scanned` : "None", sub: layout === "region" ? "illustrative: PARTITIONED BY (region)" : "the table has no partition column" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: layout === "flat" ? `● Table: ${read.files} files, no partition column` : `● Table (illustrative): ${REGIONS.length} region folders, ${read.files} files` },
    { at: 2, line: west ? "● Query: region = 'West'. Planner prunes 3 folders" : "● Query: all rows. Every file is opened" },
    { at: T.move, line: `● ${read.read} ${plural(read.read, "file")} read: ${fmtSize(read.bytes)} cut into ${read.parts.length} pallets` },
    { at: T.end - 400, line: "✓ Rooms chose the files; pallets split the work" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Two senses",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "table", label: "Table", at: 0 },
      { id: "read", label: "Read", at: T.move },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["partition-room", "pallet", "crate", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[7],
};
