"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { AnswerRack, BenchPin, Mover, QueryToken, Stockroom, useStateAt, type AnswerRackState, type StockroomState } from "../service-counter";
import type { StepDef } from "../types";
import { MS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { AnswerCard, Cluster, RidingCrate, YardCrates } from "./parts";
import { askLane, benchPinAt, cardLane, fetchLane, printLane, RACK_F, STATIONS, STOCK_F, WINDOW_AT, YARD_GATE } from "./world";

/* Step 1 · Setup — one query runs twice: the first run reads the yard and fills the stockroom and the rack; the second is handed a printed answer. MODELLED times. */

const ST = STATIONS.all;
const T = { ask1: 400, at1: 1700, fetch: 1800, stocked: 3300, print: 3400, printed: 4200, ask2: 4600, at2: 5800, card: 5900, hit: 7000, end: 7400, done: 7800 } as const;
const FETCH = [0, 1, 2];
const ms = (n: number) => `${Math.round(n)} ms`;

function Scene() {
  const rack = useStateAt<AnswerRackState>([[T.card, "hit"]], "idle");
  const stock = useStateAt<StockroomState>([[T.stocked, "warm"]], "cold");
  const busy = useStateAt<"idle" | "busy">([[T.at1, "busy"], [T.stocked, "idle"]], "idle");
  const items: PlateItem[] = [
    { id: "rack", at: [(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r0, RACK_F.h], dx: -20, dy: -40, factory: ["ANSWER RACK", "RESULT CACHE"], technical: ["Result cache", "same query, tables not updated"] },
    { id: "stock", at: [(STOCK_F.c0 + STOCK_F.c1) / 2, STOCK_F.r0, STOCK_F.h], dx: -20, dy: -44, factory: ["STOCKROOM", "DISK CACHE ON LOCAL SSD"], technical: ["Disk cache", "copies of data files on local SSD"] },
    { id: "yard", at: [YARD_GATE[0], 46.2, 0.2], dx: 40, dy: -46, factory: ["STORAGE YARD", "WHERE THE FILES LIVE"], technical: ["Cloud object storage", "contosolake (ADLS Gen2)"] },
    { id: "pin", at: [benchPinAt(0)[0], benchPinAt(0)[1], 2.1], dx: -20, dy: -52, factory: ["BENCH PIN", "SPARK CACHE: CODE ASKS FOR IT"], technical: ["Spark cache", "df.cache() on a cluster"] },
    { id: "window", at: [WINDOW_AT[0], 52.9, 2.2], dx: -120, dy: -38, factory: ["COUNTER WINDOW", "THE WAREHOUSE CLUSTER"], technical: ["SQL warehouse cluster", "driver and workers"] },
  ];
  return (
    <>
      <World>
        <AnswerRack f={RACK_F} state={rack} />
        <Stockroom f={STOCK_F} state={stock} />
        <YardCrates slots={Array.from({ length: 11 }, () => "live" as const)} />
        <BenchPin c={benchPinAt(0)[0]} r={benchPinAt(0)[1]} h={benchPinAt(0)[2]} state="pinned" sizeGB={3} label="orders_df" />
        <Cluster busy={busy === "busy" ? 2 : 0} />
        <Mover path={askLane()} t0={T.ask1} t1={T.at1} showAfter={false}>
          <QueryToken />
        </Mover>
        {FETCH.map((i) => (
          <Mover key={i} path={fetchLane(i)} t0={T.fetch + i * 350} t1={T.fetch + i * 350 + 1100} showAfter={false}>
            <RidingCrate />
          </Mover>
        ))}
        <Mover path={printLane()} t0={T.print} t1={T.printed} showAfter={false}>
          <AnswerCard />
        </Mover>
        <Mover path={askLane()} t0={T.ask2} t1={T.at2} showAfter={false}>
          <QueryToken />
        </Mover>
        <Mover path={cardLane()} t0={T.card} t1={T.hit} showAfter={false}>
          <AnswerCard />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const n = usePassed([T.stocked, T.hit]);
  return (
    <>
      <MiniOverlay label="Time to answer · modelled" value={n === 0 ? "…" : n === 1 ? `${ms(MS.storage)} from storage` : `${ms(MS.storage)} → ${ms(MS.result)}`} />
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
  const done = usePassed([T.hit]) > 0;
  const facts: Fact[] = [
    { id: "result", label: "Result cache · modelled", value: ms(MS.result), sub: "the answer is handed over: no files, no compute", better: "lower" },
    { id: "disk", label: "Disk cache · modelled", value: ms(MS.disk), sub: "files read from local SSD, query still computed", better: "lower" },
    { id: "storage", label: "Storage only · modelled", value: ms(MS.storage), sub: "files read from the yard, query computed", better: "lower" },
    { id: "now", label: "Second ask", value: done ? "Answer handed over" : "Running", sub: "same query, nothing changed" },
  ];
  const log = useTimedLog("s1", [
    { at: T.ask1 + 100, line: PANELS[1].log[0] },
    { at: T.printed, line: PANELS[1].log[1] },
    { at: T.hit, line: PANELS[1].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Caches",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "First ask", at: T.ask1 },
      { id: "again", label: "Ask again", at: T.ask2 },
      { id: "hit", label: "Answer handed over", at: T.hit },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "stockroom", "bench-pin", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[1],
};
