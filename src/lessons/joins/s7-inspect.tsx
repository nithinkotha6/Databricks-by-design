"use client";

import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BlueprintRoll, PAD_SCALE, Pallet, ReferenceSheets, slotTop, SortingHub } from "../spark-floor";
import { HashBoard, MergeZipper } from "./parts";
import { NODE, WORKERS, type Strategy } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { PLANS, planTab, type Target } from "./plan";
import { useJoins } from "./store";
import { bayCenter, HUB_AT, ORDERS_R, padOf, PAD, ROLL_AT, SHEET_HOME, ST as REST } from "./world";

/* Step 7 · Inspect — BroadcastHashJoin vs SortMergeJoin in EXPLAIN: pick a plan line and its part of the floor is ringed. */

/** The whole floor raised and a little smaller so its content sits in the top 60% above the drawer. */
const ST: Station = { ...REST, s: 0.56, cy: 340 };
const T = { end: 1800, inspect: 1000 } as const;

/** The floor at rest for the plan on show: orders on the pads, then the small side broadcast, or both sides shuffled and joined. */
function Resting({ plan }: { plan: Strategy }) {
  return (
    <>
      <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state="released" />
      {plan === "broadcast" ? (
        <>
          <SortingHub />
          <ReferenceSheets executors={WORKERS} driver />
          {Array.from({ length: 8 }, (_, i) => {
            const { bay, pad } = padOf(i);
            const [c, r, h] = slotTop(bay, pad);
            return <Pallet key={i} c={c} r={r} h={h} size="large" scale={PAD_SCALE} state="running" />;
          })}
        </>
      ) : (
        <>
          <SortingHub state="fetching" open count="×2" />
          {[0, 1, 2, 3].map((q) => {
            const [bc, br] = bayCenter(q);
            const [oc, orr, oh] = slotTop(q, PAD.orders);
            const [pc, pr, ph] = slotTop(q, PAD.products);
            return (
              <g key={q}>
                <Pallet c={oc} r={orr} h={oh} size="large" scale={PAD_SCALE} state="running" tab={q} />
                <Pallet c={pc} r={pr} h={ph} size="small" scale={PAD_SCALE} tab={q} />
                {plan === "sort-merge" ? <MergeZipper c={bc} r={br} zipping /> : <HashBoard c={bc} r={br} probing />}
              </g>
            );
          })}
        </>
      )}
    </>
  );
}

/** The plate and ring for a plan line's part of the floor. */
function plateOf(target: Target, ring: boolean): PlateItem {
  const [bc, br] = bayCenter(2);
  const ringColor = ring ? "var(--focus-ring)" : undefined;
  switch (target) {
    case "plan":
      return { id: "plan", at: ROLL_AT, dx: 26, dy: -24, ring: ringColor, factory: ["THE PLAN"], technical: ["physical plan", "AdaptiveSparkPlan"] };
    case "orders":
      return { id: "orders", at: [5.2, ORDERS_R, 0.2], dx: -30, dy: -34, ring: ringColor, factory: ["ORDERS LINE"], technical: ["FileScan", "contoso.silver.orders"] };
    case "products":
      return { id: "products", at: [7.2, 3.6, 0.2], dx: 24, dy: 56, ring: ringColor, factory: ["PRODUCTS LINE"], technical: ["FileScan", "products"] };
    case "copy":
      return { id: "copy", at: SHEET_HOME, dx: 26, dy: -20, ring: ringColor, factory: ["COPY OF PRODUCTS", "FOR EVERY WORKSTATION"], technical: ["BroadcastExchange", "broadcast variable"] };
    case "bhj":
      return { id: "bhj", at: [bc, br, 1.05], dx: 60, dy: 30, ring: ringColor, factory: ["LOOK UP ON THE SPOT"], technical: ["BroadcastHashJoin", "BuildRight"] };
    case "hub":
      return { id: "hub", at: HUB_AT, dx: 60, dy: 60, ring: ringColor, factory: ["SORTING HUB"], technical: ["Exchange", "hashpartitioning(product_id, 200)"] };
    case "sort":
      return { id: "sort", at: slotTop(0, PAD.orders), dx: -150, dy: 40, ring: ringColor, factory: ["SORTED BY KEY"], technical: ["Sort", "product_id ASC"] };
    case "smj":
      return { id: "smj", at: [bc, br, 1.05], dx: 60, dy: 30, ring: ringColor, factory: ["MERGE ZIPPER"], technical: [NODE["sort-merge"], "equal keys paired"] };
    case "shj":
      return { id: "shj", at: [bc, br, 1.05], dx: 60, dy: 30, ring: ringColor, factory: ["HASH BOARD"], technical: [NODE["shuffle-hash"], "BuildRight"] };
  }
}

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function usePicked() {
  const plan = useJoins((s) => s.plan);
  const line = useJoins((s) => s.line);
  const target = line === null ? null : (PLANS[plan][line]?.target ?? null);
  return { plan, line, target };
}

function Scene() {
  const { plan, target } = usePicked();
  const items: PlateItem[] = [plateOf("plan", target === "plan"), ...(target && target !== "plan" ? [plateOf(target, true)] : [])];
  return (
    <>
      <World>
        <Resting plan={plan} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

const lineOf = (plan: Strategy, target: Target) => PLANS[plan].findIndex((l) => l.target === target);

function Overlays() {
  const schedule = useSchedule();
  const { plan, line } = usePicked();
  const set = useJoins((s) => s.set);
  const showMe = () => {
    set({ plan: "sort-merge", line: lineOf("sort-merge", "smj") });
    open();
    schedule(() => set({ plan: "sort-merge", line: lineOf("sort-merge", "hub") }), 1800);
  };
  return (
    <>
      <MiniOverlay label="In this plan" value={plan === "broadcast" ? "1 broadcast · 0 shuffles" : "2 shuffles"} />
      <ControlsOverlay>
        <ControlSegmented<Strategy>
          label="The floor shows"
          value={plan}
          onChange={(v) => set({ plan: v, line: null })}
          options={[
            { value: "broadcast", label: "Broadcast" },
            { value: "sort-merge", label: "Sort-merge" },
            { value: "shuffle-hash", label: "Hash" },
          ]}
        />
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EXPLAIN"
        tabs={(["broadcast", "sort-merge", "shuffle-hash"] as const).map((s) => planTab(s, plan === s ? line : null, (i) => set({ plan: s, line: i })))}
      />
    </>
  );
}

function Panel() {
  const { plan } = usePicked();
  const facts: Fact[] = [
    { id: "join", label: "Join node", value: NODE[plan], sub: plan === "broadcast" ? "products is under 10 MB" : plan === "sort-merge" ? "products is over 10 MB" : "needs a SHUFFLE_HASH hint" },
    { id: "ex", label: "Exchanges", value: plan === "broadcast" ? "1 BroadcastExchange" : "2 hashpartitioning", sub: plan === "broadcast" ? "under the small side only" : "one under each side" },
    { id: "sort", label: "Sort nodes", value: plan === "sort-merge" ? 2 : 0, sub: plan === "sort-merge" ? "one under each side" : "no sort needed", better: "lower" },
    { id: "aqe", label: "Plan shown", value: "Initial plan", sub: "EXPLAIN does not run the query: AQE has not re-planned it" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● EXPLAIN printed the physical plan: no task ran" },
    { at: 500, line: `● Join node: ${NODE[plan]}` },
    { at: T.inspect, line: plan === "broadcast" ? "✓ One BroadcastExchange, no shuffle of orders" : "✓ An Exchange and a Sort under each side" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the plan" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Plan",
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
  legend: { focal: legendFromDictionary(["blueprint-roll", "reference-sheet", "sorting-hub", "merge-zipper", "hash-board"]), context: [] },
  realNames: REAL_NAMES[7],
};
