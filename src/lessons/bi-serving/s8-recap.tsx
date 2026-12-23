"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CASE_F, COUNTER_F, FACT_F, QUEUE_C, QUEUE_R0, QUEUE_R1, QueueLane, ReportScreen } from "../service-counter";
import { FACT, fmtGB, fmtTime, MV } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, SCREEN } from "./world";

/* Step 8 · Recap — drop each idea on the part of the lot it describes (everything rests built: the gold view, the dedicated BI warehouse, the clustered table, the cache on). */

const ST = BI_ST;
const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "screen", label: "A page load sends one query per visual", objectId: "report-screen", keepLabel: true, accepts: ["screen"], hint: "The Power BI report screen: its visuals are the queries." },
  { id: "fact", label: "Scanning the raw fact table for every visual overloads the warehouse", objectId: "table-bay", keepLabel: true, accepts: ["fact"], hint: "The big raw fact table on the west side of the BI zone." },
  { id: "mv", label: "Gold materialized view: totals computed once, refreshed on a schedule", objectId: "display-case", keepLabel: true, accepts: ["mv"], hint: "The gold view in its display case, east of the fact table." },
  { id: "cluster", label: "Cluster on the filter columns so queries skip files", objectId: "table-bay", keepLabel: true, accepts: ["mv", "fact"], hint: "Clustering is a layout of a table: the one the visuals read, or the table behind it." },
  { id: "cache", label: "The result cache hands back a saved answer, no scan", objectId: "service-counter", keepLabel: true, accepts: ["counter"], hint: "The service counter: the warehouse that answers (or remembers) the query." },
  { id: "dedicated", label: "A dedicated warehouse keeps ETL out of the BI queue", objectId: "queue-lane", keepLabel: true, accepts: ["queue"], hint: "The queue lane in front of the counter: whose queries wait in it." },
];
const SHOW_ME: Record<string, string> = { screen: "screen", fact: "fact", mv: "mv", cluster: "mv", cache: "counter", dedicated: "queue" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const TARGETS: DropTarget[] = [
  { id: "screen", label: "The report screen", shape: { kind: "rect", rect: silhouette(ST, around(SCREEN[0], SCREEN[1], 1.2, 0.3, 2)) } },
  { id: "fact", label: "The raw fact table", shape: { kind: "rect", rect: silhouette(ST, FACT_F) } },
  { id: "mv", label: "The gold materialized view", shape: { kind: "rect", rect: silhouette(ST, { ...CASE_F, h: 1.6 }) } },
  { id: "counter", label: "The service counter", shape: { kind: "rect", rect: silhouette(ST, COUNTER_F) } },
  { id: "queue", label: "The queue lane", shape: { kind: "rect", rect: silhouette(ST, { c0: QUEUE_C - 0.8, c1: QUEUE_C + 0.8, r0: QUEUE_R0, r1: QUEUE_R1, h: 0.6 }) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string, at: string | undefined): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "screen":
      return { id, at: AT.screen, dx: 70, dy: 70, ring, factory: ["ONE QUERY PER VISUAL", "ABOUT 30 A PAGE LOAD (ILLUSTRATIVE)"], technical: ["DirectQuery", "one SELECT per visual"] };
    case "fact":
      return { id, at: AT.fact, dx: -10, dy: 70, ring, factory: ["RAW TABLE: SCAN FOR EVERY VISUAL", "THE WAREHOUSE OVERLOADS"], technical: [FACT, "no pre-aggregation"] };
    case "mv":
      return { id, at: AT.mv, dx: -90, dy: 70, ring, factory: ["TOTALS COMPUTED ONCE", "GOLD MATERIALIZED VIEW"], technical: [MV, "refreshed on a schedule"] };
    case "cluster":
      return at === "fact"
        ? { id, at: AT.fact, dx: -10, dy: 124, ring, factory: ["CLUSTERED ON THE FILTERS", "QUERIES SKIP FILES"], technical: ["CLUSTER BY (ship_date, region)", "data skipping"] }
        : { id, at: AT.mv, dx: -90, dy: 124, ring, factory: ["CLUSTERED ON THE FILTERS", "QUERIES SKIP FILES"], technical: ["CLUSTER BY (ship_date, region)", "data skipping"] };
    case "cache":
      return { id, at: AT.counter, dx: 120, dy: -30, ring, factory: ["SAVED ANSWER, NO SCAN", "RESULT CACHE"], technical: ["Query result cache", "from_result_cache = true"] };
    default:
      return { id, at: AT.queue, dx: 130, dy: 15, ring, factory: ["BI QUERIES ONLY", "DEDICATED WAREHOUSE"], technical: ["Dedicated SQL warehouse", "no ETL in the queue"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useBi.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: 12, c1: 46, r0: 1, r1: 27, h: 0 };

function Scene() {
  const placed = useBi((s) => s.placed);
  const placedAt = useBi((s) => s.placedAt);
  const picked = useBi((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state="current" docked={1} />
        <QueueLane count={0} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map((id) => named(id, placedAt[id]))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useBi.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useBi((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useBi.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useBi((s) => s.placed);
  const picked = useBi((s) => s.picked);
  const hint = useBi((s) => s.hint);
  const { res } = useStepCfg(8);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "scan", label: "Data per query · modelled", value: fmtGB(res.scanGBPerQuery), sub: "gold view, clustered: from about 102 GB raw", better: "lower" },
    { id: "page", label: "Page time · modelled", value: fmtTime(res.pageSec), sub: "cache on, dedicated warehouse", better: "lower" },
    { id: "default", label: "The docs' default", value: "DirectQuery", sub: "with Dual dimensions; Import for small, static reports" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useBi.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["report-screen", "table-bay", "display-case", "service-counter"]), context: [] },
  realNames: REAL_NAMES[8],
};
