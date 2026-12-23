"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ViewFrame } from "../security-office";
import { CostBoard } from "./board";
import { CHECK_COST, CHECK_LABEL, fmtCost, partitionsRead, REGIONS, relativeCost, type CheckFn, type Pattern, type Predicate } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Analyst, analystPlates, Cabinets, FilterRule, Lanes, Run, SsnBar } from "./scene";
import { useRcs } from "./store";
import { CABINET, SCREEN, ST_ONE } from "./world";

/* Step 6 · Trade-off — Per-row function cost, and dynamic views as the other pattern. Everything on the cost board is MODELLED and illustrative. */

const T = { run: 300, end: 3000 } as const;

const VIEW_AT: readonly [number, number] = [SCREEN.c, SCREEN.r1 + 0.7];

function useChoice() {
  const fn = useRcs((s) => s.fn);
  const pattern = useRcs((s) => s.pattern);
  const predicate = useRcs((s) => s.predicate);
  return { fn, pattern, predicate, cost: relativeCost(fn, pattern, predicate), read: partitionsRead(pattern, predicate) };
}

function Scene() {
  const { fn, pattern, predicate } = useChoice();
  const filter = pattern === "filter";
  const items: PlateItem[] = [
    ...analystPlates(["west"]),
    filter
      ? { id: "screen", at: [SCREEN.c, SCREEN.r1, 0.5], dx: -150, dy: 78, factory: ["FILTER SCREEN", "ALSO A BARRIER"], technical: ["row filter", "SecureView barrier"] }
      : { id: "view", at: [VIEW_AT[0], VIEW_AT[1], 0.9], dx: 20, dy: 30, factory: ["VIEW FRAME", "THE RULE IS IN THE VIEW"], technical: ["dynamic view", "employees_v · illustrative"] },
    ...(filter ? [{ id: "cabinet", at: [CABINET.filter[0], CABINET.filter[1], 1.0], dx: -170, dy: -36, factory: ["FUNCTION CABINET", CHECK_LABEL[fn].toUpperCase()], technical: ["region_filter", CHECK_LABEL[fn]] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Lanes who={["west"]} />
        <Analyst who="west" />
        <Run who="west" t0={T.run} filter mask />
        {filter ? <FilterRule viewer="west" /> : <ViewFrame c={VIEW_AT[0]} r={VIEW_AT[1]} scale={1.4} name="employees_v" full="employees_v (illustrative)" />}
        {filter && <SsnBar viewer="west" />}
        {filter && <Cabinets filter />}
      </World>
      <AnchoredPlates station={ST_ONE} items={items} />
      <Screen>
        <CostBoard x={624} y={160} fn={fn} pattern={pattern} predicate={predicate} />
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { fn, pattern, predicate, cost } = useChoice();
  const set = useRcs((s) => s.set);
  const showMe = () => {
    set({ fn: "case", pattern: "filter", predicate: "call" });
    schedule(() => set({ predicate: "plain" }), 1800);
    schedule(() => set({ predicate: "call", pattern: "view" }), 3600);
    schedule(() => set({ pattern: "filter", predicate: "plain", fn: "python" }), 5400);
  };
  return (
    <>
      <MiniOverlay label="Relative cost · modelled" value={fmtCost(cost)} />
      <ControlsOverlay>
        <ControlSegmented<CheckFn>
          label="Check function"
          value={fn}
          onChange={(v) => set({ fn: v })}
          options={[
            { value: "case", label: "CASE" },
            { value: "lookup", label: "Lookup" },
            { value: "python", label: "Python" },
          ]}
        />
        <ControlSegmented<Pattern>
          label="Where the rule lives"
          value={pattern}
          onChange={(v) => set({ pattern: v })}
          options={[
            { value: "filter", label: "Row filter" },
            { value: "view", label: "Dynamic view" },
          ]}
        />
        <ControlSegmented<Predicate>
          label="The query asks for West with"
          value={predicate}
          onChange={(v) => set({ predicate: v })}
          options={[
            { value: "plain", label: "Plain =" },
            { value: "call", label: "Function call" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fn, pattern, predicate, cost, read } = useChoice();
  const facts: Fact[] = [
    { id: "check", label: "Check cost per row · illustrative", value: `${CHECK_COST[fn]}× a plain CASE`, sub: CHECK_LABEL[fn], better: "lower" },
    { id: "read", label: "Partitions read · modelled", value: `${read} of ${REGIONS.length}`, sub: read > 1 ? "the function predicate stayed above the barrier" : "the predicate pruned the rest", better: "lower" },
    { id: "cost", label: "Relative cost · modelled", value: fmtCost(cost), sub: "1.00× = one partition, no check", better: "lower" },
    { id: "barrier", label: "Probing barrier", value: pattern === "filter" ? "Secure view" : "None", sub: pattern === "filter" ? "the price of the protection" : "a dynamic view has no secure-view barrier" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● ${pattern === "filter" ? "Row filter" : "Dynamic view"} with a ${CHECK_LABEL[fn]} check (illustrative ${CHECK_COST[fn]}× per row)` },
    { at: 700, line: `● The query asks for West with a ${predicate === "plain" ? "plain comparison" : "function call"}` },
    { at: 1400, line: read > 1 ? `▲ ${read} of ${REGIONS.length} partitions read: relative cost ${fmtCost(cost)} (modelled)` : `✓ ${read} of ${REGIONS.length} partitions read: relative cost ${fmtCost(cost)} (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST_ONE,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "rule", label: "The rule", at: 0 },
      { id: "query", label: "The query", at: 700 },
      { id: "cost", label: "Cost", at: 1400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["filter-screen", "view-frame", "function-cabinet", "redaction-bar"]), context: [] },
  realNames: REAL_NAMES[6],
};
