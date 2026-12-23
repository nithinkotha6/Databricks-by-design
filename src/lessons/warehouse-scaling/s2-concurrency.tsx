"use client";

import { World } from "@/sim/Stage";
import { Dim } from "@/sim/primitives/yard";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmt, queueBots } from "../migration/peak";
import { useSchedule } from "../ledger-room/hooks";
import { CEILING, COUNTER_F, POOL_F, PoolBase, ReportScreen, WarehouseBay, queueSlot, reportScreenAt, warehouseFrameAt, morningFrame } from "../service-counter";
import { JobHall, JOB_F, ArrivalStream, PoolLoads, poolAt, useMin, useRestart } from "./parts";
import { ONE_END, ONE_PACE, SIZE, SLOTS, morningRun, oneClusterRun, PAYOFF_ST, fmtInt, plural } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling, type Show } from "./store";

/* Step 2 · Mechanism: about 10 queries run at a time on one cluster and the rest queue; and who stands in the queue: ONE pool shared by Synapse ETL, Qlik landing and Power BI, or a warehouse that only serves reports. */

const ST = PAYOFF_ST;
const T0 = ONE_PACE;

/** The pool at 06:00 in the morning of lesson 00.01 (illustrative): the queue the Power BI users stand in. */
const SIX = morningFrame(morningRun(24, 60), 6);

function useBurst() {
  const queries = useScaling((s) => s.queries);
  const show = useScaling((s) => s.show);
  const run = oneClusterRun(queries);
  const min = useMin(ONE_PACE);
  const frame = warehouseFrameAt(run, min);
  const previous = warehouseFrameAt(run, Math.max(0, min - 0.25));
  return { queries, show, run, min, frame, previous };
}

function Scene() {
  const { queries, show, frame, previous } = useBurst();
  const dimSyn = show === "databricks";
  const dimDbx = show === "synapse";
  const counterTop: [number, number, number] = [(COUNTER_F.c0 + COUNTER_F.c1) / 2 + 2.5, COUNTER_F.r0 + 0.4, COUNTER_F.h];
  const [qc, qr] = queueSlot(6);
  const waiting = frame.queued;
  const screenState = waiting > 0 ? "waiting" : frame.running > 0 ? "loading" : "current";
  const items: PlateItem[] = [
    ...(dimSyn
      ? []
      : [
          {
            id: "pool",
            at: [(POOL_F.c0 + POOL_F.c1) / 2, POOL_F.r0, POOL_F.h] as const,
            dx: -80,
            dy: -40,
            ring: "var(--danger-text)",
            factory: ["ONE POOL FOR ALL THREE", "ETL · QLIK · POWER BI"],
            technical: ["Dedicated SQL pool", "Synapse ETL, Qlik Replicate and Power BI share it"],
          } satisfies PlateItem,
          { id: "pbi", at: poolAt(7.15, 5.0, 1.1), dx: 34, dy: 10, ring: "var(--danger-text)", factory: [`WAITS BEHIND ETL · ${SIX.sample.wait} MIN`, "ILLUSTRATIVE"], technical: ["Power BI queued behind ETL", `${SIX.sample.wait} min at 06:00 (illustrative)`] } satisfies PlateItem,
        ]),
    ...(dimDbx
      ? []
      : [
          {
            id: "counter",
            at: counterTop,
            dx: 30,
            dy: -36,
            ring: waiting > 0 ? "var(--warning-text)" : undefined,
            factory: [`ONE CLUSTER · ${SLOTS} SLOTS`, `${frame.running} RUNNING · ${waiting} WAITING`],
            technical: ["1 cluster, about 10 concurrent queries", `${frame.running} running · ${waiting} queued`],
          } satisfies PlateItem,
          { id: "queue", at: [qc, qr, 0.5] as const, dx: 40, dy: 10, factory: ["REPORTS ONLY IN THIS LINE"], technical: ["Queue holds dashboard queries only"] } satisfies PlateItem,
          { id: "job", at: [(JOB_F.c0 + JOB_F.c1) / 2, JOB_F.r0 + 1, 2.2] as const, dx: 24, dy: -34, factory: ["ETL ON ITS OWN JOB COMPUTE", "NOT IN THE LINE"], technical: ["Job cluster for the ETL job", "separate from the warehouse"] } satisfies PlateItem,
        ]),
  ];
  return (
    <>
      <World>
        <Dim on={dimSyn}>
          <PoolBase queued={queueBots(SIX.sample.wait)} sparkBusy />
          <PoolLoads etl={3} qlik={3} t0={600} gap={1100} />
        </Dim>
        <Dim on={dimDbx}>
          <JobHall />
          {[0, 1].map((k) => {
            const [c, r] = reportScreenAt(k);
            return <ReportScreen key={k} c={c} r={r} state={screenState} docked={1} />;
          })}
          <WarehouseBay frame={frame} previous={previous} size={SIZE} maxClusters={1} parts={{ backroom: false, meter: false }} />
          <ArrivalStream k={0} count={Math.min(8, Math.ceil(queries / 10))} t0={T0} gap={180} />
          <ArrivalStream k={1} count={Math.min(8, Math.ceil(queries / 10))} t0={T0 + 90} gap={180} />
        </Dim>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { queries, show, frame } = useBurst();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ queries: 60, show: "both" });
    schedule(() => restart({ queries: 60, show: "databricks" }), 9500);
  };
  return (
    <>
      <MiniOverlay label="Queued on the warehouse" value={`${frame.queued} queries`} />
      <ControlsOverlay>
        <Slider label="Queries at once" value={queries} min={10} max={80} step={5} onChange={(v) => restart({ queries: v, show })} format={(v) => `${v} queries`} />
        <ControlSegmented<Show>
          label="Look at"
          value={show}
          onChange={(v) => set({ show: v })}
          options={[
            { value: "both", label: "Both" },
            { value: "synapse", label: "Pool" },
            { value: "databricks", label: "Warehouse" },
          ]}
        />
        <ControlButton onClick={() => restart({ queries, show })}>Send the burst</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { queries, run, frame } = useBurst();
  const drained = run.frames.find((f) => f.min >= 1.5 && f.queued === 0 && f.running === 0);
  const facts: Fact[] = [
    { id: "sent", label: "Queries sent", value: queries, sub: "all in one minute (illustrative)" },
    { id: "slots", label: "Running now", value: frame.running, unit: `of ${SLOTS}`, sub: "about 10 per cluster: a recommendation, not a limit" },
    { id: "queued", label: "Waiting now", value: frame.queued, sub: `peak ${fmtInt(run.peakQueued)} · limit 1,000`, better: "lower" },
    { id: "pool", label: "The pool's longest wait", value: SIX.sample.wait, unit: "min", sub: `at 06:00, of ${fmt(CEILING)} DWU (illustrative)`, better: "lower" },
  ];
  const wait = Math.max(0, queries - SLOTS);
  const log = useTimedLog("s2", [
    { at: 1, line: `● One cluster: ${SLOTS} query slots, reports only` },
    { at: T0, line: `▲ ${plural(queries, "query", "queries")} arrive at once` },
    { at: wait > 0 ? Math.round(T0 + ONE_PACE * 0.5) : undefined, line: `▲ ${plural(wait, "query", "queries")} wait: only ${SLOTS} run at a time` },
    { at: drained ? Math.round(drained.min * ONE_PACE) : undefined, line: "✓ The queue is empty again" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Both sides",
  script: {
    duration: ONE_END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "burst", label: "Burst", at: T0 },
      { id: "queue", label: "Queue", at: Math.round(T0 + ONE_PACE * 0.8) },
      { id: "drain", label: "Drained", at: ONE_END - 700 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["queue-lane", "query-token", "service-counter", "cluster-hall"]), context: legendFromDictionary(["sealed-warehouse"]) },
  realNames: REAL_NAMES[2],
};
