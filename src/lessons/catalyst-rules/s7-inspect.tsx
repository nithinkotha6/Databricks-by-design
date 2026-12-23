"use client";

import type { KeyboardEvent } from "react";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSweptView } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { findNode, findNodes, parentIdOf, phase, PlanText, PlanTree, type NodeMarks, type PlanNode } from "../query-engine";
import { PlanBoard } from "./board";
import { useTechnicalTree } from "./hooks";
import { bracket, NAIVE_PHYS, OPTIMIZED_PHYS, SCAN_OFF, SCAN_ON, schemaPairs, SPARK, wrapMono } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCatalyst } from "./store";
import { INK, RACK, ST, TREE } from "./world";

/* Step 7 · Inspect — PushedFilters and ReadSchema in the real FileScan node, in the Inspect drawer, with the matching cards on the bench. */

const T = { end: 1800, inspect: 1000 } as const;
type Which = "on" | "off";

const SCAN = { on: SCAN_ON, off: SCAN_OFF } as const;
const PHYS = { on: OPTIMIZED_PHYS, off: NAIVE_PHYS } as const;
const PHASE = { on: "rules-optimized", off: "rules-naive" } as const;

/** The part of the physical plan on the bench: the join and what feeds it (with the filter above it, where the naive plan keeps it). */
function subtreeOf(which: Which): PlanNode {
  const root = PHYS[which];
  const join = findNodes(root, (n) => n.op === "BroadcastHashJoin")[0];
  const parentId = parentIdOf(join.id);
  const parent = parentId ? findNode(root, parentId) : undefined;
  return parent && parent.op === "Filter" ? parent : join;
}
const TREES = { on: subtreeOf("on"), off: subtreeOf("off") } as const;

const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function usePicked() {
  const plan = useCatalyst((s) => s.plan);
  const node = useCatalyst((s) => s.node);
  const scan = SCAN[plan];
  return { plan, node, scan, onScan: node === scan.node.id };
}

const WIDTH_CHARS = 38;

function ReadoutCard({ y, h, factory, technical, ring, onPick, children }: { y: number; h: number; factory: string; technical: string; ring: boolean; onPick: () => void; children: React.ReactNode }) {
  const tech = useSweptView(RACK.x + RACK.w / 2) === "technical";
  const onKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPick();
    }
  };
  return (
    <g transform={`translate(${RACK.x} ${y})`} role="button" tabIndex={0} aria-label={`${technical} of the orders scan`} onClick={onPick} onKeyDown={onKey} className="cursor-pointer outline-none">
      <rect x={0.5} y={0.5} width={RACK.w - 1} height={h - 1} rx={6} fill="var(--mat-paper-top)" stroke={ring ? "var(--focus-ring)" : "var(--mat-paper-edge)"} strokeWidth={ring ? 2.25 : 1} />
      <rect x={0.5} y={0.5} width={RACK.w - 1} height={24} rx={6} fill={INK} />
      <rect x={0.5} y={14} width={RACK.w - 1} height={11} fill={INK} />
      <text x={10} y={13} dominantBaseline="central" className={tech ? "font-mono" : "font-sign"} fontSize={tech ? 10.5 : 11.5} fontWeight={600} letterSpacing={tech ? undefined : "0.05em"} fill="#F9F5ED">
        {tech ? technical : factory}
      </text>
      {children}
    </g>
  );
}

/** The two fields of the orders FileScan of the plan on show, as big readable cards. */
function ScanCards() {
  const { plan, scan, onScan } = usePicked();
  const set = useCatalyst((s) => s.set);
  const pick = () => set({ node: onScan ? null : scan.node.id });
  const pushed = scan.facts.pushed.flatMap((f) => wrapMono(f, WIDTH_CHARS));
  const pairs = schemaPairs(scan.facts.schema);
  return (
    <g>
      <ReadoutCard y={156} h={176} factory="WHAT THE READER WAS HANDED" technical="PushedFilters" ring={onScan} onPick={pick}>
        {pushed.length === 0 ? (
          <text x={10} y={46} className="font-mono" fontSize={10.5} fill={INK} opacity={0.8}>
            [] nothing was handed over
          </text>
        ) : (
          pushed.slice(0, 11).map((l, i) => (
            <text key={i} x={10} y={42 + i * 13} className="font-mono" fontSize={10} fill={plan === "on" ? "var(--success-text)" : INK}>
              {l}
            </text>
          ))
        )}
      </ReadoutCard>
      <ReadoutCard y={342} h={156} factory="COLUMNS IT UNLOADS" technical="ReadSchema" ring={onScan} onPick={pick}>
        {pairs.slice(0, 7).map(([name, type], i) => (
          <text key={name} x={10} y={42 + i * 15} className="font-mono" fontSize={10.5} fill={INK}>
            {`${name}`}
            <tspan x={140} fill="var(--text-secondary)">
              {type}
            </tspan>
          </text>
        ))}
        <text x={RACK.w - 10} y={146} textAnchor="end" className="font-mono" fontSize={10} fontWeight={700} fill={plan === "on" ? "var(--success-text)" : INK}>
          {`${pairs.length} of 6 columns`}
        </text>
      </ReadoutCard>
    </g>
  );
}

function Scene() {
  const { plan, node, scan, onScan } = usePicked();
  const set = useCatalyst((s) => s.set);
  const technical = useTechnicalTree();
  const tree = TREES[plan];
  const marks: NodeMarks = plan === "on" ? { [scan.node.id]: ["pushed", "pruned"] } : {};
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · THE SCAN NODE" technical="Physical plan · orders FileScan" evidence="real">
        <PlanTree key={plan} root={tree} box={TREE} technical={technical} marks={marks} highlight={onScan ? [scan.node.id] : undefined} selected={node} onSelect={(id) => set({ node: id })} aria="The physical plan around the join: pick the orders scan to see what it was handed and what it reads" />
      </PlanBoard>
      <ScanCards />
    </Screen>
  );
}

function PlanTab({ which }: { which: Which }) {
  const plan = useCatalyst((s) => s.plan);
  const node = useCatalyst((s) => s.node);
  const set = useCatalyst((s) => s.set);
  const p = phase(PHASE[which], "physical")!;
  return (
    <PlanText
      text={p.text}
      root={p.root}
      selected={plan === which ? node : null}
      onSelect={(id) => set({ plan: which, node: id })}
      caption={`Physical plan, captured from a real run of open-source ${SPARK} (local mode, a small local copy of the orders schema). Databricks prints more detail. Pick the orders FileScan line.`}
      label={which === "on" ? "Physical plan with the default rules" : "Physical plan with ten rules switched off"}
    />
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { plan, scan } = usePicked();
  const set = useCatalyst((s) => s.set);
  const showMe = () => {
    set({ plan: "off", node: SCAN_OFF.node.id });
    open();
    schedule(() => set({ plan: "on", node: SCAN_ON.node.id }), 2200);
  };
  return (
    <>
      <MiniOverlay label="Scan node" value={`${scan.facts.pushed.length} pushed · ${scan.facts.columns.length} of 6 columns`} />
      <ControlsOverlay>
        <ControlSegmented<Which> label="Plan shown" value={plan} onChange={(v) => set({ plan: v, node: null })} options={[{ value: "on", label: "Default rules" }, { value: "off", label: "Rules off" }]} />
        <ControlButton onClick={open}>Open the plan</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="EXPLAIN"
        tabs={[
          { id: "on", label: "Default rules", content: <PlanTab which="on" /> },
          { id: "off", label: "Rules off", content: <PlanTab which="off" /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const { plan, scan } = usePicked();
  const f = scan.facts;
  const facts: Fact[] = [
    { id: "pushed", label: "PushedFilters", value: f.pushed.length, sub: f.pushed.length ? "handed to the reader" : "nothing handed over" },
    { id: "schema", label: "ReadSchema", value: `${f.columns.length} of 6 columns`, sub: f.columns.join(", ") },
    { id: "data", label: "DataFilters", value: f.data.length, sub: "every test on a data column" },
    { id: "plan", label: "Plan shown", value: plan === "on" ? "Default rules" : "Rules off", sub: `real output, ${SPARK}` },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● EXPLAIN printed the physical plan: no task ran" },
    { at: 500, line: "● Orders FileScan: PushedFilters and ReadSchema" },
    { at: T.inspect, line: plan === "on" ? `✓ Rules on: ${f.pushed.length} filters pushed, ${f.columns.length} of 6 columns read` : `✓ Rules off: ${bracket(f.pushed)}, ${f.columns.length} of 6 columns read` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the plan" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Scan node",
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
  legend: { focal: legendFromDictionary(["plan-card", "exchange-card", "reference-sheet", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[7],
};
