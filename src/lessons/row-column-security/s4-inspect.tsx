"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { Footprint } from "@/sim/iso";
import { Floor } from "@/sim/primitives/shapes";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { PLAN_PART, type PlanId, type PlanPart } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planTab } from "./plan";
import { Analyst, Cabinets, FilterRule, Lanes, Run, SsnBar } from "./scene";
import { useRcs } from "./store";
import { BAY, PUCK_AT, SCREEN, ssnColumn, ST_RAISED } from "./world";

/* Step 4 · Inspect — The rewritten plan with the filter and mask applied (an ILLUSTRATIVE plan, labelled so): pick a plan line and its part of the floor is ringed. */

const T = { run: 300, end: 2600, inspect: 1400 } as const;

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

const around = (f: Footprint, d: number): Footprint => ({ c0: f.c0 - d, c1: f.c1 + d, r0: f.r0 - d, r1: f.r1 + d, h: 0 });
/** The ground the ring goes round for each plan part. */
const RING: Record<PlanPart, Footprint> = {
  query: { c0: PUCK_AT.west[0] - 0.6, c1: PUCK_AT.west[0] + 0.6, r0: PUCK_AT.west[1] - 0.5, r1: PUCK_AT.west[1] + 0.5, h: 0 },
  secure: around({ c0: BAY.c0, c1: SCREEN.c + 0.15, r0: BAY.r0, r1: BAY.r1, h: 0 }, 0.12),
  mask: around(ssnColumn, 0.06),
  filter: { c0: SCREEN.c - 0.3, c1: SCREEN.c + 0.3, r0: SCREEN.r0 - 0.15, r1: SCREEN.r1 + 0.15, h: 0 },
  scan: around(BAY, 0.1),
};

const PLATE: Record<PlanPart, (ring: string | undefined) => PlateItem> = {
  query: (ring) => ({ id: "query", at: [PUCK_AT.west[0], PUCK_AT.west[1], 0.9], dx: -70, dy: -26, ring, factory: ["THE QUERY", "SELECT *"], technical: ["Project", "SELECT * FROM employees"] }),
  secure: (ring) => ({ id: "secure", at: [BAY.c1 + 0.2, BAY.r0 + 0.6, 0.3], dx: 20, dy: -70, ring, factory: ["SECURE VIEW", "THE TABLE'S RULES"], technical: ["SecureView", "the barrier over the scan"] }),
  mask: (ring) => ({ id: "mask", at: [ssnColumn.c0 + 0.85, ssnColumn.r0, 0.2], dx: -190, dy: -34, ring, factory: ["REDACTION BAR", "THE MASK"], technical: ["Project", "CASE WHEN … AS ssn"] }),
  filter: (ring) => ({ id: "filter", at: [SCREEN.c, SCREEN.r1, 1.0], dx: 10, dy: 50, ring, factory: ["FILTER SCREEN", "THE ROW FILTER"], technical: ["Filter", "if (is_account_group_member…)"] }),
  scan: (ring) => ({ id: "scan", at: [BAY.c0 + 0.3, BAY.r0 + 3.8, 0.2], dx: -150, dy: -20, ring, factory: ["THE TABLE", "8 ROWS · ILLUSTRATIVE"], technical: ["FileScan parquet", "contoso.hr.employees"] }),
};

function usePicked() {
  const plan = useRcs((s) => s.plan);
  const node = useRcs((s) => s.node);
  const part = node === null ? null : (PLAN_PART[plan][node] ?? null);
  return { plan, node, part };
}

function Scene() {
  const { part } = usePicked();
  const ring = "var(--focus-ring)";
  const items: PlateItem[] = part === null ? [PLATE.query(undefined), PLATE.scan(undefined)] : part === "query" ? [PLATE.query(ring)] : [PLATE.query(undefined), PLATE[part](ring)];
  return (
    <>
      <World>
        <Lanes who={["west"]} />
        <Analyst who="west" />
        <Run who="west" t0={T.run} filter mask />
        <FilterRule viewer="west" />
        <SsnBar viewer="west" />
        <Cabinets filter mask />
        {part && <Floor f={RING[part]} stroke={ring} strokeWidth={3} />}
      </World>
      <AnchoredPlates station={ST_RAISED} items={items} />
    </>
  );
}

const nodeOf = (plan: PlanId, part: PlanPart): string | null => Object.entries(PLAN_PART[plan]).find(([, p]) => p === part)?.[0] ?? null;

function Overlays() {
  const schedule = useSchedule();
  const { plan, node } = usePicked();
  const set = useRcs((s) => s.set);
  const showMe = () => {
    set({ plan: "rewritten", node: nodeOf("rewritten", "filter") });
    open();
    schedule(() => set({ plan: "rewritten", node: nodeOf("rewritten", "mask") }), 1800);
    schedule(() => set({ plan: "rewritten", node: nodeOf("rewritten", "secure") }), 3600);
  };
  return (
    <>
      <MiniOverlay label="Plan · illustrative" value={plan === "typed" ? "no rules in the plan" : "filter + mask inside"} />
      <ControlsOverlay>
        <ControlSegmented<PlanId>
          label="Plan shown"
          value={plan}
          onChange={(v) => set({ plan: v, node: null })}
          options={[
            { value: "typed", label: "As typed" },
            { value: "rewritten", label: "Rewritten" },
          ]}
        />
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EXPLAIN"
        tabs={(["rewritten", "typed"] as const).map((id) => planTab(id, plan === id ? node : null, (n) => set({ plan: id, node: n })))}
      />
    </>
  );
}

function Panel() {
  const { plan, part } = usePicked();
  const rewritten = plan === "rewritten";
  const facts: Fact[] = [
    { id: "plan", label: "Plan shown", value: rewritten ? "As the engine runs it" : "As typed", sub: "illustrative: not a captured plan" },
    { id: "rules", label: "Rules in the plan", value: rewritten ? 2 : 0, sub: rewritten ? "a row filter and a column mask" : "the SELECT * alone" },
    { id: "where", label: "Where they sit", value: rewritten ? "SecureView" : "none", sub: rewritten ? "over the table scan" : "the scan is bare" },
    { id: "picked", label: "Picked line", value: part ?? "none", sub: "pick a line to ring its part of the floor" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● EXPLAIN printed the plan: no task ran" },
    { at: 500, line: rewritten ? "● SecureView: the filter and the mask sit over the scan" : "● As typed: a Project over a bare scan" },
    { at: T.inspect, line: rewritten ? "✓ The rules are in the plan, not in the analyst's query" : "✓ Switch to the rewritten plan to see the rules" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<InspectCard label="Open the plan" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST_RAISED,
  zone: "The plan",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "plan", label: "Plan printed", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["filter-screen", "redaction-bar", "table-bay", "plan-card"]), context: [] },
  realNames: REAL_NAMES[4],
};
