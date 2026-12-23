"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, MV_SQL, usePassedEach, type CaseState } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, RIGHT, RowsCard, SqlCard } from "./cards";
import { CORRECTION, stageOf, staleOf } from "./data";
import { EditRing, Live, OrderSlip } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, intoOrders, ST } from "./world";

/* Step 4 · Mechanism — the inputs change (a customer is corrected, two orders land); the case goes stale; a refresh makes the result match the inputs now. Skipped: it stays stale. */

const T = { change: 600, land: 1900, stale: 2200, refresh0: 3400, refresh1: 5000, end: 6400 } as const;
const NEW = [1004, 1005] as const;
type Refresh = "on" | "skip";

function useRun() {
  const refresh = useSt((s) => s.refresh);
  const [changed, stale, refreshing, fresh] = usePassedEach([T.change, T.stale, T.refresh0, T.refresh1]);
  const refreshed = refresh === "on" && fresh;
  const before = stageOf(0);
  const after = stageOf(3);
  const rows = refreshed ? after.mv : before.mv;
  const caseState: CaseState = refreshed ? "fresh" : refresh === "on" && refreshing ? "refreshing" : stale ? "stale" : "fresh";
  return { refresh, changed, stale, refreshing, refreshed, rows, caseState, customers: stale ? after.customers : before.customers };
}

function Scene() {
  const { refresh, changed, refreshed, rows, caseState, customers } = useRun();
  const items: PlateItem[] = [
    ...(changed ? [{ id: "fix", at: AT.dim, dx: 6, dy: -40, ring: "var(--info-text)", factory: ["INPUTS CHANGE", `CUSTOMER 102: ${CORRECTION.from} → ${CORRECTION.to}`], technical: ["Source tables change", "customers row 102, two new orders"] } satisfies PlateItem] : []),
    ...(caseState === "stale" ? [{ id: "mv", at: AT.mvBay, dx: 30, dy: 62, ring: "var(--warning-text)", factory: ["STALE CASE", "CORRECT AS OF THE LAST REFRESH"], technical: ["Materialized view", "not refreshed since the inputs changed"] } satisfies PlateItem] : []),
    ...(refreshed ? [{ id: "ok", at: AT.mvBay, dx: 30, dy: 62, ring: "var(--success-text)", factory: ["FRESH CASE", "MATCHES THE INPUTS NOW"], technical: ["Refresh complete", "= the batch query over current inputs"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Live caseState={caseState}>
          {changed && <EditRing />}
          {NEW.map((id, i) => (
            <Mover key={`${refresh}-${id}`} path={intoOrders(i)} t0={T.change + i * 400} t1={T.land + i * 100} showAfter={false}>
              <OrderSlip id={id} />
            </Mover>
          ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RowsCard
          x={LEFT.x}
          w={LEFT.w}
          title="MATERIALIZED VIEW · GOLD"
          sub="contoso.gold.orders_enriched_mv"
          rows={rows}
          stale={staleOf(rows, customers)}
          fresh={refreshed ? [...NEW, 1002] : []}
          foot={[
            caseState === "refreshing"
              ? { text: "refreshing…", tone: "muted" }
              : refreshed
                ? { text: "✓ result = the query over the current inputs", tone: "ok" }
                : caseState === "stale"
                  ? { text: refresh === "skip" ? "▲ refresh skipped: still the old result" : "▲ inputs changed: waiting for the refresh", tone: "warn" }
                  : { text: "✓ result = the query over the current inputs", tone: "ok" },
          ]}
        />
        <SqlCard x={RIGHT.x} w={RIGHT.w} title="THE DEFINITION" sql={MV_SQL} foot={[{ text: "a batch query: no STREAM(…)", tone: "muted" }]} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { refresh, caseState } = useRun();
  const set = useSt((s) => s.set);
  const restart = (next: Refresh) => {
    player.reset();
    set({ refresh: next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Materialized view" value={caseState === "fresh" ? "Fresh ✓" : caseState === "refreshing" ? "Refreshing" : "Stale ▲"} />
      <ControlsOverlay>
        <ControlSegmented<Refresh> label="Refresh" value={refresh} onChange={restart} options={[{ value: "on", label: "Runs" }, { value: "skip", label: "Skipped" }]} />
        <ControlButton onClick={() => restart(refresh)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { refresh, caseState, rows } = useRun();
  const facts: Fact[] = [
    { id: "state", label: "The view is", value: caseState === "fresh" ? "Fresh" : caseState === "refreshing" ? "Refreshing" : "Stale", sub: "correct as of its last refresh" },
    { id: "rows", label: "Rows in the view", value: rows.length, sub: "illustrative orders" },
    { id: "inputs", label: "Inputs now", value: "5 orders", sub: "customer 102 is West" },
    { id: "refresh", label: "Refresh", value: refresh === "on" ? "Runs" : "Skipped", sub: "set by the control" },
  ];
  return <MigPanel specs={PANELS} n={4} facts={facts} times={[T.change, T.stale, refresh === "on" ? T.refresh1 : Infinity]} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Materialized view",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "change", label: "Inputs change", at: T.change },
      { id: "stale", label: "Stale", at: T.stale },
      { id: "refresh", label: "Refresh", at: T.refresh0 },
      { id: "fresh", label: "Fresh", at: T.refresh1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["display-case", "table-bay", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[4],
};
