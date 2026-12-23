"use client";

import { useEffect } from "react";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, useTimedLog, type DropTarget } from "../kit";
import { fmtInt } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { PlanTree, type NodeMarks } from "../query-engine";
import { PlanBoard, Tag } from "./board";
import { useTechnicalTree } from "./hooks";
import { MeterPanel, Readouts, ROW } from "./meters";
import { bracket, CBO, idsOf, OPTIMIZED, SCAN_ON } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { rackRect, RuleRack } from "./rack";
import { useCatalyst } from "./store";
import { cardRects, INK, METER, ST, TREE } from "./world";

/* Step 8 · Recap — help the optimizer: drop each idea on the rule card, the scan or the stats sheet it belongs to. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "push", label: "Moves the filter down to the scan", objectId: "qc-gate", keepLabel: true, accepts: ["r-pushdown"], hint: "That is predicate pushdown: PushDownPredicates moves a filter down the tree until it sits right above the scan." },
  { id: "prune", label: "Reads only the columns the query uses", objectId: "column-compartment", keepLabel: true, accepts: ["r-pruning"], hint: "That is column pruning: ColumnPruning keeps only the used columns, and ReadSchema shrinks." },
  { id: "fold", label: "Works out 60 * 60 once, while planning", objectId: "record", keepLabel: true, accepts: ["r-folding"], hint: "That is constant folding: ConstantFolding computes what does not depend on any row, once." },
  { id: "reorder", label: "Joins the smallest result first", objectId: "merge-point", keepLabel: true, accepts: ["r-reorder"], hint: "That is the cost-based optimizer's join reordering, and it works from row counts." },
  { id: "udf", label: "A function on the filter column: never handed to the scan", objectId: "question-card", keepLabel: true, accepts: ["scan"], hint: "The scan's PushedFilters lists what it was handed. A function on the column never gets there." },
  { id: "stats", label: "ANALYZE TABLE after a big load", objectId: "packing-slip", keepLabel: true, accepts: ["stats"], hint: "Row counts and column statistics come from ANALYZE TABLE; join reordering needs them fresh." },
];
const SHORT: Record<string, string> = { push: "pushdown", prune: "pruning", fold: "folding", reorder: "join order", udf: "not pushed", stats: "fresh stats" };
const SHOW_ME: Record<string, string> = { push: "r-pushdown", prune: "r-pruning", fold: "r-folding", reorder: "r-reorder", udf: "scan", stats: "stats" };

const SCAN_ID = idsOf(OPTIMIZED, "Relation")[0];
const RECTS = cardRects([OPTIMIZED], OPTIMIZED);
const STATS_RECT = { x: METER.x + 16, y: METER.y + ROW.cells, w: 186, h: 48 };
const MARKS: NodeMarks = {
  [idsOf(OPTIMIZED, "Filter")[0]]: "pushed",
  ...Object.fromEntries(idsOf(OPTIMIZED, "Project").map((id) => [id, "pruned" as const])),
};

/** Where each drop lands, in frame coordinates. */
const rect4 = (r: { x: number; y: number; w: number; h: number }): readonly [number, number, number, number] => [r.x - 3, r.y - 3, r.x + r.w + 3, r.y + r.h + 3];
const TARGETS: DropTarget[] = [
  { id: "r-pushdown", label: "The predicate pushdown card", shape: { kind: "rect", rect: [...rackRect("pushdown")] } },
  { id: "r-pruning", label: "The column pruning card", shape: { kind: "rect", rect: [...rackRect("pruning")] } },
  { id: "r-folding", label: "The constant folding card", shape: { kind: "rect", rect: [...rackRect("folding")] } },
  { id: "r-reorder", label: "The join reordering card", shape: { kind: "rect", rect: [...rackRect("reorder")] } },
  { id: "scan", label: "The orders scan", shape: { kind: "rect", rect: [...rect4(RECTS.get(SCAN_ID)!)] } },
  { id: "stats", label: "The stats sheet", shape: { kind: "rect", rect: [...rect4(STATS_RECT)] } },
];

/** The place on screen where a placed chip's tag goes: the top right corner of its target (below the stats sheet, so it clears the title). */
function tagAt(targetId: string): { x: number; y: number } {
  const t = TARGETS.find((q) => q.id === targetId)!;
  const r = (t.shape as { rect: readonly [number, number, number, number] }).rect;
  return { x: r[2] - 6, y: targetId === "stats" ? r[3] + 6 : r[1] };
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useCatalyst.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useCatalyst((s) => s.placed);
  const placedAt = useCatalyst((s) => s.placedAt);
  const picked = useCatalyst((s) => s.picked);
  const set = useCatalyst((s) => s.set);
  const place = usePlace();
  const technical = useTechnicalTree();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · THE FINISHED PLAN" technical="Optimizer · optimized logical plan" evidence="real">
        <PlanTree root={OPTIMIZED} box={TREE} technical={technical} marks={MARKS} aria="The optimized plan: the filter above the orders scan, Project nodes keeping four columns" />
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: "available" }, pruning: { state: "available" }, folding: { state: "available" }, reorder: { state: "available" } }} />
      <MeterPanel factory="THE SCAN NODE AND THE STATS SHEET" technical="orders FileScan · table statistics" tag={{ text: "REAL PLAN", tone: "success" }}>
        <g>
          <rect x={STATS_RECT.x} y={STATS_RECT.y} width={STATS_RECT.w} height={STATS_RECT.h} rx={4} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
          <text x={STATS_RECT.x + 10} y={STATS_RECT.y + 16} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
            STATS SHEET
          </text>
          <text x={STATS_RECT.x + 10} y={STATS_RECT.y + 34} className="font-mono" fontSize={10} fill={INK} opacity={0.85}>
            {`orders · ${fmtInt(CBO.orders)} rows`}
          </text>
        </g>
        <Readouts
          rows={[
            { label: "PushedFilters", text: bracket(SCAN_ON.facts.pushed) },
            { label: "ReadSchema", text: SCAN_ON.facts.schema },
          ]}
        />
      </MeterPanel>
      {placed.map((id) => {
        const at = tagAt(placedAt[id] ?? SHOW_ME[id]);
        return <Tag key={id} x={at.x} y={at.y} text={`✓ ${SHORT[id]}`} tone="success" />;
      })}
      <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
    </Screen>
  );
}

function Overlays() {
  const placed = useCatalyst((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useCatalyst.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useCatalyst((s) => s.placed);
  const picked = useCatalyst((s) => s.picked);
  const hint = useCatalyst((s) => s.hint);
  const { waiting } = useGate("recap");
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "pushed", label: "Handed to the scan", value: `${SCAN_ON.facts.pushed.length} tests`, sub: "PushedFilters of the optimized plan" },
    { id: "cols", label: "Columns read", value: `${SCAN_ON.facts.columns.length} of 6`, sub: "ReadSchema of the optimized plan" },
    { id: "habit", label: "The habit", value: done ? "Read the scan node" : "Check the scan node", sub: "PushedFilters and ReadSchema" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: "● Recap: four rules, one habit" },
    { at: done ? T.recap + 300 : undefined, line: "✓ Simple predicates, fresh statistics · 8 of 8 steps" },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useCatalyst.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["rule-card", "plan-card", "stats-sheet", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[8],
};
