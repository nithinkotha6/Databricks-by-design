"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { AnswerRack, BenchPin, Stockroom } from "../service-counter";
import type { StepDef } from "../types";
import { sparkRun, V0, V1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Cluster, Ledger, MemoryGauge, YardCrates } from "./parts";
import { useCaching } from "./store";
import { benchPinAt, GAUGE_AT, LEDGER_F, pageAt, RACK_F, STATIONS, STOCK_F, WINDOW_AT, YARD_F } from "./world";

/* Step 8 · Recap — drop each idea on the part of the hall it describes (everything rests: the rack holds a card, the stockroom is warm, one DataFrame is pinned). */

const ST = STATIONS.all;
const T = { recap: 800, end: 1500 } as const;
const ring = "var(--success-text)";

const CHIPS: RecapChipRule[] = [
  { id: "rack", label: "Same query, tables not updated: the answer is handed over", objectId: "answer-rack", keepLabel: true, accepts: ["rack"], hint: "The answer rack: the result cache hands over a printed answer." },
  { id: "ledger", label: "A table update invalidates the cached answer", objectId: "ledger-page", keepLabel: true, accepts: ["ledger"], hint: "The ledger: an update is a new commit, a new table version." },
  { id: "stock", label: "Copies of data files on local SSD, dropped when a file changes", objectId: "stockroom", keepLabel: true, accepts: ["stock"], hint: "The stockroom: the disk cache keeps files, not answers." },
  { id: "yard", label: "No cache has it: the read goes to cloud storage", objectId: "storage-yard", keepLabel: true, accepts: ["yard"], hint: "The storage yard: where a read ends up when no cache can serve it." },
  { id: "pin", label: "df.cache() pins a DataFrame in memory: you release it", objectId: "bench-pin", keepLabel: true, accepts: ["pin"], hint: "The bench pin: the Spark cache is code you write and unpersist." },
  { id: "gauge", label: "Cache too much and memory pressure evicts it", objectId: "stage-gauge", keepLabel: true, accepts: ["gauge"], hint: "The memory gauge: cached data and running queries share the executor's memory." },
  { id: "window", label: "The query history shows which cache served a query", objectId: "counter-window", keepLabel: true, accepts: ["window"], hint: "The counter window: every statement runs there, and the query history records it." },
];
const SHOW_ME: Record<string, string> = { rack: "rack", ledger: "ledger", stock: "stock", yard: "yard", pin: "pin", gauge: "gauge", window: "window" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const PIN = benchPinAt(0);
const PAGES: Footprint = { c0: LEDGER_F.c0, c1: LEDGER_F.c1 + 3.2, r0: LEDGER_F.r0 - 0.1, r1: LEDGER_F.r1 + 0.1, h: 0.9 };
const [gx, gy] = project(ST, GAUGE_AT[0], GAUGE_AT[1], GAUGE_AT[2]);
const BEFORE = sparkRun(0, "MEMORY_AND_DISK", "little");

const TARGETS: DropTarget[] = [
  { id: "rack", label: "The answer rack", shape: { kind: "rect", rect: silhouette(ST, RACK_F) } },
  { id: "ledger", label: "The ledger", shape: { kind: "rect", rect: silhouette(ST, PAGES) } },
  { id: "stock", label: "The stockroom", shape: { kind: "rect", rect: silhouette(ST, STOCK_F) } },
  { id: "yard", label: "The storage yard", shape: { kind: "rect", rect: silhouette(ST, { ...YARD_F, h: 0.5 }) } },
  { id: "pin", label: "The bench pin", shape: { kind: "rect", rect: silhouette(ST, around(PIN[0], PIN[1], 0.8, 0.7, 1.9), 8) } },
  { id: "gauge", label: "The memory gauge", shape: { kind: "rect", rect: [gx - 76, gy - 22, gx + 76, gy + 20] } },
  { id: "window", label: "The counter window", shape: { kind: "rect", rect: silhouette(ST, around(WINDOW_AT[0], WINDOW_AT[1], 1.8, 2.2, 2.1), 6) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const [pc, pr] = pageAt(2);
  switch (id) {
    case "rack":
      return { id, at: [(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r0, RACK_F.h], dx: -30, dy: -40, ring, factory: ["RESULT CACHE", "SAME QUERY, TABLES UNCHANGED"], technical: ["Result cache", "24 hours, invalidated on update"] };
    case "ledger":
      return { id, at: [pc + 0.3, pr, 0.6], dx: 20, dy: -88, ring, factory: ["NEW COMMIT, NEW VERSION", "THE CACHED ANSWER IS INVALID"], technical: ["table update", "result cache invalidated"] };
    case "stock":
      return { id, at: [(STOCK_F.c0 + STOCK_F.c1) / 2, STOCK_F.r0, STOCK_F.h], dx: -10, dy: -58, ring, factory: ["DISK CACHE", "FILES ON LOCAL SSD"], technical: ["Disk cache", "stale files dropped automatically"] };
    case "yard":
      return { id, at: [YARD_F.c1 - 3, YARD_F.r0, 0.4], dx: 20, dy: -34, ring, factory: ["CLOUD STORAGE", "WHEN NO CACHE HAS IT"], technical: ["Cloud object storage", "contosolake (ADLS Gen2)"] };
    case "pin":
      return { id, at: [PIN[0], PIN[1], 2.3], dx: -150, dy: -56, ring, factory: ["SPARK CACHE", "YOU CACHE, YOU RELEASE"], technical: ["Spark cache", "df.cache(), df.unpersist()"] };
    case "gauge":
      return { id, at: [GAUGE_AT[0], GAUGE_AT[1], GAUGE_AT[2]], dx: 90, dy: -34, ring, factory: ["MEMORY PRESSURE", "CACHED DATA GETS EVICTED"], technical: ["Spark unified memory", "evictions, GC pauses"] };
    default:
      return { id, at: [WINDOW_AT[0], 52.9, 2.2], dx: -170, dy: -30, ring, factory: ["QUERY HISTORY", "WHICH CACHE SERVED IT"], technical: ["system.query.history", "from_result_cache, read_io_cache_percent"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCaching.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: -1, c1: 38.5, r0: 45.5, r1: 59.5, h: 0 };

function Scene() {
  const placed = useCaching((s) => s.placed);
  const picked = useCaching((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Ledger versions={[V0 - 1, V0, V1]} />
        <AnswerRack f={RACK_F} state="idle" />
        <Stockroom f={STOCK_F} state="warm" />
        <YardCrates slots={Array.from({ length: 11 }, () => "live" as const)} />
        <Cluster />
        <BenchPin c={PIN[0]} r={PIN[1]} h={PIN[2]} state="pinned" sizeGB={3} label="orders_df" />
        <MemoryGauge unifiedGB={BEFORE.unifiedGB} storageUsedGB={BEFORE.usedGB} executionGB={2} pressure={BEFORE.pressure} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useCaching.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useCaching((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useCaching.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useCaching((s) => s.placed);
  const picked = useCaching((s) => s.picked);
  const hint = useCaching((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "result", label: "Result cache", value: "Answers", sub: "invalidated when a table is updated; 24 hours (docs)" },
    { id: "disk", label: "Disk cache", value: "Files", sub: "local SSD; stale files dropped automatically (docs)" },
    { id: "spark", label: "Spark cache", value: "Your DataFrame", sub: "in memory; you release it" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCaching.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "stockroom", "bench-pin", "storage-yard"]), context: [] },
  realNames: REAL_NAMES[8],
};
