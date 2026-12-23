"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Switch } from "@/components/ui/Switch";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { plural } from "../ledger-room/artifacts";
import { fmtSize, Mover, Pallet, ReferenceSheets, SortingHub, usePassedEach, useStateAt } from "../spark-floor";
import { avoidStats, CUSTOMERS_BYTES, EXECUTORS, isFiltered, ROWS, TOTAL_CHIPS, type Avoid } from "./data";
import { Chip, chipInfo, MapperPallet, palletTop } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useShuffle } from "./store";
import { HUB, mapperAt, mapperChipAt, MAPPER_SCALE, ST } from "./world";

/* Step 8 · Avoid it — filter early, pre-aggregate, broadcast the small side: less reaches the hub. */

const TOP = palletTop("large", MAPPER_SCALE);
const T = { hub: 900, copy: 1500, end: 3600 } as const;
const COPY_AT = Array.from({ length: EXECUTORS }, (_, i) => T.copy + i * 350);
const CUSTOMERS: [number, number] = [16.0, 11.5];
const INTO_HUB: [number, number] = [HUB.c0 + 0.4, 11.5];

function useAvoid(): Avoid {
  const filter = useShuffle((s) => s.filter);
  const pre = useShuffle((s) => s.pre);
  const broadcast = useShuffle((s) => s.broadcast);
  return { filter, pre, broadcast };
}

function Scene() {
  const avoid = useAvoid();
  const stats = avoidStats(avoid);
  const copied = usePassedEach(COPY_AT).filter(Boolean).length;
  const hub = useStateAt<"idle" | "writing">([[T.hub, "writing"]], "idle");
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const [pc, pr] = mapperAt(3);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -40, dy: -46, factory: [`${stats.exchanges} ${plural(stats.exchanges, "TRIP")} THROUGH THE HUB`], technical: [`${stats.exchanges} ${plural(stats.exchanges, "Exchange")} in the plan`, "hashpartitioning(…)"] },
    { id: "orders", at: [pc, pr, TOP], dx: -30, dy: 56, factory: [`ORDERS: ${stats.kept} ${plural(stats.kept, "CHIP")}`, avoid.pre ? "ADDED UP PER PALLET" : "RAW ROWS: 2 PER CHIP"], technical: [avoid.filter ? "filtered early" : "unfiltered", avoid.pre ? "pre-aggregated" : "raw rows"] },
    { id: "customers", at: [CUSTOMERS[0], CUSTOMERS[1], 0.4], dx: -130, dy: -30, factory: ["CUSTOMERS · 8 MB"], technical: ["small table", avoid.broadcast ? "BroadcastExchange" : "Exchange hashpartitioning"] },
    ...(avoid.broadcast && copied > 0 ? [{ id: "sheets", at: [17.5, 16.5, 0.9], dx: -20, dy: 52, ring: "var(--success-text)", factory: ["A COPY IN EVERY BAY"], technical: ["broadcast join", "one copy per executor"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <SortingHub state={hub} count={fmtSize(stats.write, 0)} />
        {ROWS.map((rows, m) => (
          <g key={m}>
            <MapperPallet m={m} />
            {rows
              .filter((row) => !(avoid.filter && isFiltered(row)))
              .map((row) => {
                const [c, r] = mapperChipAt(m, row.slot);
                return <Chip key={row.slot} c={c} r={r} h={TOP} dest={row.dest} layers={avoid.pre ? 1 : 2} hover={chipInfo(row, true)} />;
              })}
          </g>
        ))}
        {avoid.broadcast ? (
          <>
            <Pallet c={CUSTOMERS[0]} r={CUSTOMERS[1]} size="small" scale={0.9} label="customers" count="8 MB" hover={{ factory: "SMALL TABLE", real: "customers · 8 MB (illustrative)", description: "Small enough to copy to every worker" }} />
            <ReferenceSheets executors={EXECUTORS} shown={copied} driver={copied > 0} />
          </>
        ) : (
          <Mover path={[[CUSTOMERS[0], CUSTOMERS[1]], INTO_HUB]} t0={T.hub} t1={T.hub + 900} showBefore showAfter={false}>
            <Pallet c={0} r={0} size="small" scale={0.9} label="customers" count="8 MB" hover={{ factory: "SMALL TABLE", real: "customers · 8 MB (illustrative)", description: "Goes through the hub like the big side" }} />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST.hub} items={items} />
    </>
  );
}

const NAMES: Record<keyof Avoid, string> = { filter: "Filter early", pre: "Pre-aggregate", broadcast: "Broadcast small side" };

function useRestart() {
  const { player } = useSim();
  const set = useShuffle((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  return (next: Avoid) => {
    player.reset();
    set(next);
    player.play();
  };
}

function Overlays() {
  const avoid = useAvoid();
  const restart = useRestart();
  const schedule = useSchedule();
  const stats = avoidStats(avoid);
  const showMe = () => {
    restart({ filter: true, pre: false, broadcast: false });
    schedule(() => restart({ filter: true, pre: true, broadcast: false }), 2400);
    schedule(() => restart({ filter: true, pre: true, broadcast: true }), 4800);
  };
  return (
    <>
      <MiniOverlay label="Shuffle write" value={fmtSize(stats.write, 0)} />
      <ControlsOverlay>
        {(Object.keys(NAMES) as Array<keyof Avoid>).map((k) => (
          <Switch key={k} label={NAMES[k]} checked={avoid[k]} onChange={(v) => restart({ ...avoid, [k]: v })} />
        ))}
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const avoid = useAvoid();
  const stats = avoidStats(avoid);
  const base = avoidStats({ filter: false, pre: false, broadcast: false });
  const facts: Fact[] = [
    { id: "write", label: "Shuffle write", value: fmtSize(stats.write, 0), sub: `${fmtSize(base.write, 0)} with none of the three`, better: "lower" },
    { id: "read", label: "Shuffle read", value: fmtSize(stats.write, 0), sub: "equal to the write", better: "lower" },
    { id: "net", label: "Network bytes", value: fmtSize(stats.network, 0), sub: avoid.broadcast ? `includes ${fmtSize(CUSTOMERS_BYTES * EXECUTORS, 0)} of copies` : "3 of every 4 bytes", better: "lower" },
    { id: "exchanges", label: "Exchanges in the plan", value: stats.exchanges, sub: avoid.broadcast ? "the big side never moves" : "both sides are shuffled", better: "lower" },
  ];
  const log = useTimedLog("s8", [
    { at: 300, line: "● Query: orders joined to customers, totaled per customer" },
    { at: avoid.filter ? T.hub : undefined, line: `● Filter early: ${TOTAL_CHIPS - stats.kept} of ${TOTAL_CHIPS} chips never reach the hub` },
    { at: avoid.pre ? T.hub : undefined, line: "● Pre-aggregate: one chip per customer per pallet" },
    { at: avoid.broadcast ? T.copy + 1200 : undefined, line: `● Broadcast: customers copied to ${EXECUTORS} workers, the orders do not move` },
    { at: T.end - 600, line: `✓ ${fmtSize(stats.write, 0)} written · ${stats.exchanges} ${plural(stats.exchanges, "Exchange")}` },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST.hub,
  zone: "Sorting hub",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "The query", at: 0 },
      { id: "hub", label: "To the hub", at: T.hub },
      { id: "copy", label: "Copies", at: T.copy },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sorting-hub", "pallet", "reference-sheet"]), context: [] },
  realNames: REAL_NAMES[8],
};
