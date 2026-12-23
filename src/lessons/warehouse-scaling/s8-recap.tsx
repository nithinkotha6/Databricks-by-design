"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { Stack } from "@/sim/primitives/objects";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { Card } from "@/components/cards/Card";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropShape, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmt, queueBots } from "../migration/peak";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import {
  CEILING,
  COUNTER_F,
  COUNTER_PLATE_AT,
  FACT_F,
  Hovered,
  POOL_F,
  PeakCompare,
  PoolBase,
  QUEUE_C,
  QUEUE_R0,
  QUEUE_R1,
  ReportScreen,
  WarehouseBay,
  info,
  morningFrame,
  queueSlot,
  reportScreenAt,
} from "../service-counter";
import { JOB_F, JobHall } from "./parts";
import { PAYOFF_ST, SIZE, fmtInt, morningRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling } from "./store";

/* Step 8 · Recap: queuing means more clusters, spilling means a bigger size, and the payoff: the same morning ends with no ETL queue in front of the dashboards. Seven chips, each tied to the lesson it came from. */

const ST = PAYOFF_ST;
const T = { open: 0, recap: 1200, end: 1800 } as const;
const MORNING = morningRun(24, 60);
const SIX = morningFrame(MORNING, 6);
const QUEUE_F: Footprint = { c0: QUEUE_C - 0.7, c1: QUEUE_C + 0.7, r0: QUEUE_R0, r1: QUEUE_R1, h: 0.4 };

const CHIPS: RecapChipRule[] = [
  { id: "ceiling", label: "30,000 DWU: nothing larger can be rented · 00.01", objectId: "sealed-warehouse", accepts: ["pool"], keepLabel: true, hint: "The ceiling belongs to the Synapse dedicated pool: its largest size. The warehouse side has no DWU ceiling." },
  { id: "slots", label: "Work waits for a free slot · 03", objectId: "queue-lane", accepts: ["queue"], keepLabel: true, hint: "Tasks queue on slots in a cluster, and queries queue on slots in a warehouse: the waiting line." },
  { id: "changes", label: "Change files land in the 4 a.m. window · 07, illustrative", objectId: "cluster-hall", accepts: ["jobs"], keepLabel: true, hint: "In the illustrative scenario, landing and loading run on job compute, away from the dashboards: the job compute hall." },
  { id: "jobend", label: "Job compute ends with the job · 10.02", objectId: "cluster-hall", accepts: ["jobs"], keepLabel: true, hint: "Compute created for a job run and gone when it ends: the job compute hall." },
  { id: "layout", label: "Layout levers: fewer files per query · 11", objectId: "table-bay", accepts: ["table"], keepLabel: true, hint: "Clustering and file layout cut what each query reads from the table: the gold fact table." },
  { id: "clusters", label: "Queuing means more clusters", objectId: "counter-window", accepts: ["counter"], keepLabel: true, hint: "A queue is about how many queries run at once: add clusters at the counter, not size." },
  { id: "size", label: "Spilling means a bigger size", objectId: "size-plate", accepts: ["plate"], keepLabel: true, hint: "Spill is about how heavy one query is: the size plate says how many clerks a window has." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { ceiling: "pool", slots: "queue", changes: "jobs", jobend: "jobs", layout: "table", clusters: "counter", size: "plate" };

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "pool", label: "The dedicated pool", shape: { kind: "poly", points: top(POOL_F) } },
  { id: "queue", label: "The queue lane", shape: { kind: "poly", points: top(QUEUE_F) } },
  { id: "counter", label: "The service counter", shape: { kind: "poly", points: top(COUNTER_F) } },
  { id: "plate", label: "The size plate", shape: spot(COUNTER_PLATE_AT[0], COUNTER_PLATE_AT[1], COUNTER_PLATE_AT[2], 20) },
  { id: "jobs", label: "The job compute hall", shape: { kind: "poly", points: top({ ...JOB_F, h: 0.3 }) } },
  { id: "table", label: "The gold fact table", shape: { kind: "poly", points: top(FACT_F) } },
];

const [qc, qr] = queueSlot(6);
const NAMED: Record<string, PlateItem> = {
  ceiling: { id: "ceiling", at: [(POOL_F.c0 + POOL_F.c1) / 2, POOL_F.r0, POOL_F.h], dx: -90, dy: -44, ring: "var(--success-text)", factory: ["30,000 DWU: THE CEILING", "NOTHING LARGER EXISTS"], technical: ["DW30000c", "largest dedicated pool size"] },
  slots: { id: "slots", at: [qc, qr, 0.5], dx: 40, dy: 12, ring: "var(--success-text)", factory: ["QUERIES QUEUE ON SLOTS", "LIKE TASKS DO"], technical: ["about 10 queries per cluster", "tasks queue on cores"] },
  changes: { id: "changes", at: [JOB_F.c0 + 5, JOB_F.r1, 0.3], dx: -150, dy: 62, ring: "var(--success-text)", factory: ["CHANGE FILES LOAD HERE", "ILLUSTRATIVE SCENARIO"], technical: ["Auto Loader on job compute", "illustrative scenario"] },
  jobend: { id: "jobend", at: [JOB_F.c0 + 5, JOB_F.r0 + 1, 2.2], dx: 24, dy: -40, ring: "var(--success-text)", factory: ["ENDS WITH THE JOB", "NO DASHBOARD WAITS"], technical: ["job cluster", "terminates with the run"] },
  layout: { id: "layout", at: [(FACT_F.c0 + FACT_F.c1) / 2, FACT_F.r0, FACT_F.h], dx: 24, dy: -40, ring: "var(--success-text)", factory: ["FEWER FILES PER QUERY", "LESS WORK, SMALLER QUEUE"], technical: ["liquid clustering", "data skipping reads fewer files"] },
  clusters: { id: "clusters", at: [(COUNTER_F.c0 + COUNTER_F.c1) / 2 + 2.5, COUNTER_F.r0 + 0.4, COUNTER_F.h], dx: 24, dy: -40, ring: "var(--success-text)", factory: ["QUEUE → MORE WINDOWS", "UP TO THE MAXIMUM AND QUOTA"], technical: ["max_num_clusters", "bounded by max and Azure vCPU quota"] },
  size: { id: "size", at: COUNTER_PLATE_AT, dx: -230, dy: -20, ring: "var(--success-text)", factory: ["SPILL → BIGGER SIZE"], technical: ["spilled_local_bytes", "choose a larger cluster size"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useScaling.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useScaling((s) => s.placed);
  const picked = useScaling((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <PoolBase queued={queueBots(SIX.sample.wait)} sparkBusy />
        <JobHall />
        <Hovered i={info("table-bay", "FACT TABLE", "contoso.gold.fact_shipments (illustrative: 2 TB)", "The big gold table the dashboards' queries read")}>
          <Stack f={FACT_F} layer="gold" />
        </Hovered>
        {[0, 1].map((k) => {
          const [c, r] = reportScreenAt(k);
          return <ReportScreen key={k} c={c} r={r} state="current" docked={1} />;
        })}
        <WarehouseBay frame={SIX.warehouse} size={SIZE} maxClusters={8} parts={{ backroom: false, meter: false }} />
        <CheckRing f={COUNTER_F} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useScaling.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useScaling((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useScaling.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useScaling((s) => s.placed);
  const picked = useScaling((s) => s.picked);
  const hint = useScaling((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "pool", label: "Pool: longest Power BI wait", value: MORNING.poolPeakWait, unit: "min", sub: `at ${fmt(CEILING)} DWU, queue for ${MORNING.synapse.filter((s) => s.backlog > 0).length * 0.5} h (illustrative)`, better: "lower" },
    { id: "wh", label: "Warehouse: longest dashboard wait", value: Math.round(MORNING.warehouse.maxWaitMin * 10) / 10, unit: "min", sub: `modelled, peak queue ${fmtInt(MORNING.peakQueuedWarehouse)} at 4 a.m. only`, better: "lower" },
    { id: "etl", label: "ETL in front of dashboards", value: "none", sub: "ETL runs on its own job compute" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={
        <div className="flex flex-col gap-4">
          <RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useScaling.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />
          <Card as="section" aria-label="The same morning on the pool and on a warehouse">
            <h3 className="type-overline text-tone">The same morning, two outcomes</h3>
            <div className="mt-2">
              <PeakCompare run={MORNING} layout="column" />
            </div>
          </Card>
        </div>
      }
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Payoff",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["sealed-warehouse", "cluster-hall", "service-counter", "queue-lane"]), context: legendFromDictionary(["size-plate"]) },
  realNames: REAL_NAMES[8],
};
