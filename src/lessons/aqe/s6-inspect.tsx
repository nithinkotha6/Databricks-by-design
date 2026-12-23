"use client";

import { InspectDrawer, type DrawerTab } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { BAY_H, SortingHub, slotTop } from "../spark-floor";
import { allNodes, findNode, PlanText, type PlanNode } from "../query-engine";
import { AqePanel, CASE_LABEL } from "./cards";
import { CASES, changedIn, planPhase, readRows, SPARK, type CaseId } from "./data";
import { REAL_NAMES } from "./panels";
import { Settled } from "./run";
import { useAqe } from "./store";
import { bayCenter, gaugeAt, HUB_AT, ROLL_AT, SHEET_HOME, ST_INSPECT as ST } from "./world";

/* Step 6 · Inspect — AdaptiveSparkPlan isFinalPlan=true: the real initial and final plan text; a picked line rings its part of the floor. */

const T = { end: 1800, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

type Target = "plan" | "stage" | "hub" | "sheet" | "read" | "join" | "agg" | "scan";

/** The part of the floor a plan operator stands for, or null when it has no part of its own. */
function targetOf(op: string): Target | null {
  if (op === "AdaptiveSparkPlan") return "plan";
  if (/QueryStage$/.test(op)) return "stage";
  if (op === "BroadcastExchange") return "sheet";
  if (op === "Exchange") return "hub";
  if (op === "AQEShuffleRead") return "read";
  if (/Join$/.test(op)) return "join";
  if (/Aggregate$/.test(op)) return "agg";
  if (/Scan/.test(op)) return "scan";
  return null;
}

function plateOf(kase: CaseId, target: Target, node: PlanNode): PlateItem {
  const ring = "var(--focus-ring)";
  const detail = node.detail.replace(/#\d+L?/g, "").slice(0, 34);
  const [gc, gr] = gaugeAt(0, kase === "coalesce" ? 1 : 2);
  const [bc, br] = bayCenter(2);
  const [rc, rr, rh] = slotTop(0, 0);
  const [sc, sr, sh] = slotTop(1, 0);
  switch (target) {
    case "plan":
      return { id: "pick", at: ROLL_AT, dx: 30, dy: -8, ring, factory: ["THE PLAN", "IS FINAL"], technical: [node.op, node.detail] };
    case "stage":
      return { id: "pick", at: [gc, gr, 0.8], dx: -190, dy: 40, ring, factory: ["QUERY STAGE", "DONE AND MEASURED"], technical: [node.op, "materialized"] };
    case "hub":
      return { id: "pick", at: HUB_AT, dx: 50, dy: 64, ring, factory: ["SORTING HUB", "THE SHUFFLE"], technical: [node.op, detail] };
    case "sheet":
      return { id: "pick", at: SHEET_HOME, dx: 30, dy: -8, ring, factory: ["COPY OF THE", "SMALL SIDE"], technical: [node.op, "broadcast"] };
    case "read":
      return { id: "pick", at: [rc, rr, rh + 0.2], dx: -190, dy: 40, ring, factory: ["ONE READ", "= ONE TASK"], technical: [node.op, node.detail] };
    case "join":
      return { id: "pick", at: [bc, br, BAY_H + 0.3], dx: 40, dy: 40, ring, factory: ["THE JOIN", "ON THE BENCH"], technical: [node.op, detail] };
    case "agg":
      return { id: "pick", at: [bc, br, BAY_H + 0.3], dx: 40, dy: 40, ring, factory: ["AGGREGATE", "ON THE BENCH"], technical: [node.op, detail] };
    case "scan":
      return { id: "pick", at: [sc, sr, sh + 0.2], dx: -190, dy: 40, ring, factory: ["THE INPUT FILES", "READ FIRST"], technical: [node.op, "Parquet"] };
  }
}

function usePicked() {
  const kase = useAqe((s) => s.kase);
  const line = useAqe((s) => s.line);
  const phase = useAqe((s) => s.phase);
  const root = line === null || phase === "specs" ? undefined : planPhase(kase, phase === "final" ? "after" : "before").root;
  const node = root && line ? findNode(root, line) : undefined;
  return { kase, line, phase, node, target: node ? targetOf(node.op) : null };
}

function Scene() {
  const { kase, node, target } = usePicked();
  // A picked line on the plan itself takes the place of the resting plan plate.
  const items: PlateItem[] = [
    ...(node && target === "plan" ? [] : [{ id: "plan", at: ROLL_AT, dx: 30, dy: -8, factory: ["THE PLAN", "AS RUN"], technical: ["AdaptiveSparkPlan", "isFinalPlan=true"] } satisfies PlateItem]),
    ...(node && target ? [plateOf(kase, target, node)] : []),
  ];
  return (
    <>
      <World>
        <SortingHub />
        <Settled kase={kase} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

/** The query choice again, inside the drawer (the controls panel is under it while it is open), beside a caption. */
function DrawerHead({ caption }: { caption: string }) {
  const kase = useAqe((s) => s.kase);
  const set = useAqe((s) => s.set);
  return (
    <div className="mb-2 flex flex-wrap items-start gap-x-4 gap-y-1">
      <div className="w-72 shrink-0">
        <ControlSegmented<CaseId> label="Query" value={kase} onChange={(c) => set({ kase: c, line: null })} options={CASES.map((c) => ({ value: c, label: CASE_LABEL[c] }))} />
      </div>
      <p className="min-w-56 flex-1 type-mono-xs text-text-secondary">{caption}</p>
    </div>
  );
}

function PlanTab({ kase, which }: { kase: CaseId; which: "final" | "initial" }) {
  const line = useAqe((s) => s.line);
  const phase = useAqe((s) => s.phase);
  const set = useAqe((s) => s.set);
  const p = planPhase(kase, which === "final" ? "after" : "before");
  const caption = `${which === "final" ? "Final plan: isFinalPlan=true, with the initial plan printed beneath it" : "Initial plan: isFinalPlan=false, as EXPLAIN prints it before the run"} · captured from open-source Apache Spark ${SPARK} on a laptop; Databricks prints more detail. Pick a line to ring its part of the floor.${which === "final" ? " Blue lines are what AQE changed." : ""}`;
  return (
    <div>
      <DrawerHead caption={caption} />
      <PlanText text={p.text} root={p.root} highlight={which === "final" ? changedIn(kase) : undefined} selected={phase === which ? line : null} onSelect={(id) => set({ line: id, phase: which })} />
    </div>
  );
}

function SpecsTab({ kase }: { kase: CaseId }) {
  const reads = readRows(kase);
  return (
    <div className="flex flex-col gap-3">
      <DrawerHead caption={`What each AQEShuffleRead reported after the run: one row per read task, in bytes, from the same real run (Spark ${SPARK}). A coalesced read covers a range of shuffle partitions; a partial read is a slice of one.`} />
      {reads.map((r, i) => (
        <div key={i} className="overflow-x-auto rounded-2 bg-code-bg py-2 type-mono-xs text-code-fg">
          <p className="px-3 pb-1 font-semibold">{r.head}</p>
          {r.rows.map((row, j) => (
            <p key={j} className="px-3 py-0.5 whitespace-pre text-code-comment">
              {row}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { kase, node } = usePicked();
  const set = useAqe((s) => s.set);
  const pick = (c: CaseId) => set({ kase: c, line: null, phase: "final" });
  const showMe = () => {
    const root = planPhase(kase, "after").root;
    const changed = allNodes(root).find(changedIn(kase));
    const hub = allNodes(root).find((n) => n.op === "Exchange");
    open();
    if (changed) set({ line: changed.id, phase: "final" });
    schedule(() => hub && set({ line: hub.id, phase: "final" }), 1800);
  };
  const tabs: DrawerTab[] = [
    { id: "final", label: "Final plan", content: <PlanTab kase={kase} which="final" /> },
    { id: "initial", label: "Initial plan", content: <PlanTab kase={kase} which="initial" /> },
    { id: "specs", label: "Partition specs", content: <SpecsTab kase={kase} /> },
  ];
  return (
    <>
      <MiniOverlay label="Plan shown" value={node ? node.op : "isFinalPlan=true"} />
      <ControlsOverlay>
        <ControlSegmented<CaseId> label="Query" value={kase} onChange={pick} options={CASES.map((c) => ({ value: c, label: CASE_LABEL[c] }))} />
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="EXPLAIN" tabs={tabs} />
    </>
  );
}

const CHANGED: Record<CaseId, string> = { coalesce: "AQEShuffleRead coalesced", broadcast: "SortMergeJoin → BroadcastHashJoin", skew: "SortMergeJoin(skew=true)" };

function Panel() {
  const { kase } = usePicked();
  const final = planPhase(kase, "after").root;
  const initial = planPhase(kase, "before").root;
  const stages = allNodes(final).filter((n) => /QueryStage$/.test(n.op)).length;
  const facts: Fact[] = [
    { id: "root", label: "Root of the final plan", value: "isFinalPlan=true", sub: "false before and while the query runs" },
    { id: "changed", label: "What AQE changed", value: CHANGED[kase], sub: "compare with the initial plan" },
    { id: "stages", label: "Query stages in the final plan", value: stages, sub: "ShuffleQueryStage, BroadcastQueryStage, ResultQueryStage" },
    { id: "ops", label: "Operators, initial → final", value: `${allNodes(initial).length} → ${allNodes(final).length}`, sub: "the final plan adds the stage and read cards" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● The query has run: the plan now reads isFinalPlan=true" },
    { at: 500, line: `● What AQE changed: ${CHANGED[kase]}` },
    { at: T.inspect, line: "✓ Compare the final plan with the initial plan beneath it" },
  ]);
  return <AqePanel n={6} facts={facts} log={log} action={<InspectCard label="Open the plan" onOpen={open} />} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Inspect",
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
  legend: { focal: legendFromDictionary(["blueprint-roll", "stage-gauge", "sorting-hub", "reference-sheet", "pallet"]), context: [] },
  realNames: REAL_NAMES[6],
};
