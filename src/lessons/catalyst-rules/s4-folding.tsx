"use client";

import { Calculator } from "lucide-react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSpan } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { PlanTreeMorph, type NodeMarks, type Rect } from "../query-engine";
import { PlanBoard } from "./board";
import { ApplyControl, useApply, useApplyCard } from "./controls";
import { useTechnicalTree } from "./hooks";
import { BytesBar, MeterPanel, ROW } from "./meters";
import { FOLD_NODES_AFTER, FOLD_NODES_BEFORE, FOLD_OFF, FOLD_ON, FOLD_SCAN_OFF, FOLD_SCAN_ON, FOLDS, idsOf, wrapMono } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { INK, METER, ST, TREE } from "./world";

/* Step 4 · Mechanism — constant folding and simplification: expressions collapse; folded tests become plain, so the scan is handed them. */

const T = { apply: 700, moved: 2100, done: 2900, end: 3500 } as const;
const TREE_BOX: Rect = { x: TREE.x, y: TREE.y, w: 240, h: TREE.h };
const LIST_X = TREE.x + 264;
const LIST_W = TREE.w - 264;
const MARKS: NodeMarks = Object.fromEntries([...idsOf(FOLD_ON, "Project"), ...idsOf(FOLD_ON, "Filter")].map((id) => [id, "folded" as const]));
const isTest = (f: string) => !f.startsWith("IsNotNull") && !f.startsWith("AlwaysTrue");
const NEW_TESTS = FOLD_SCAN_ON.pushed.filter(isTest);
const CHARS = Math.floor(LIST_W / 6.1);
const ROW_H = 76;

/** The four expressions of the query as the plan prints them with ConstantFolding off, collapsing to what the plan prints with it on. */
function ExprRows({ progress }: { progress: MotionValue<number> }) {
  const before = useTransform(progress, [0.2, 0.5], [1, 0]);
  const after = useTransform(progress, [0.45, 0.75], [0, 1]);
  return (
    <g>
      {FOLDS.map((f, i) => {
        const y = TREE.y + 8 + i * ROW_H;
        return (
          <g key={f.id}>
            <text x={LIST_X} y={y + 4} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
              {f.sql}
            </text>
            <line x1={LIST_X} x2={LIST_X + LIST_W} y1={y + 12} y2={y + 12} stroke="var(--mat-paper-edge)" strokeWidth={0.75} opacity={0.5} />
            <motion.g style={{ opacity: before }}>
              {wrapMono(f.before, CHARS).map((line, k) => (
                <text key={k} x={LIST_X} y={y + 28 + k * 13} className="font-mono" fontSize={10} fill={INK} opacity={0.8}>
                  {line}
                </text>
              ))}
            </motion.g>
            <motion.text x={LIST_X} y={y + 28} className="font-mono" fontSize={11} fontWeight={700} fill="var(--success-text)" style={{ opacity: after }}>
              {f.after ?? "dropped: always true"}
            </motion.text>
          </g>
        );
      })}
    </g>
  );
}

/** What the scan is handed, before and after: the chips that appear are the folded tests. */
function Chips({ progress }: { progress: MotionValue<number> }) {
  const off = useTransform(progress, [0.45, 0.75], [1, 0]);
  const on = useTransform(progress, [0.5, 0.8], [0, 1]);
  const row = (items: readonly string[], opacity: MotionValue<number>, key: string) => {
    const widths = items.map((c) => c.length * 6.1 + 12);
    const xs = widths.map((_, i) => METER.x + 16 + widths.slice(0, i).reduce((a, b) => a + b + 6, 0));
    return (
      <motion.g key={key} style={{ opacity }}>
        {items.map((c, i) => {
          const w = widths[i];
          const at = xs[i];
          const fresh = NEW_TESTS.includes(c);
          return (
            <g key={c} transform={`translate(${at} ${METER.y + ROW.cells + 22})`}>
              <rect width={w} height={18} rx={9} fill={fresh ? "var(--success-tint)" : "var(--mat-paper-base)"} stroke={fresh ? "var(--success-fill)" : "var(--mat-paper-edge)"} strokeWidth={1} />
              <text x={w / 2} y={9.5} textAnchor="middle" dominantBaseline="central" className="font-mono" fontSize={10} fill={fresh ? "var(--success-text)" : INK} fontWeight={fresh ? 700 : 400}>
                {c}
              </text>
            </g>
          );
        })}
      </motion.g>
    );
  };
  return (
    <g>
      <text x={METER.x + 16} y={METER.y + ROW.cells + 8} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
        PushedFilters, as the real plans print them
      </text>
      {row(FOLD_SCAN_OFF.pushed, off, "off")}
      {row(FOLD_SCAN_ON.pushed, on, "on")}
    </g>
  );
}

function Scene() {
  const morph = useSpan(T.apply, T.moved);
  const nodes = useTransform(morph, [0.2, 0.75], [FOLD_NODES_BEFORE, FOLD_NODES_AFTER], { clamp: true });
  const done = usePassed([T.moved]) > 0;
  const technical = useTechnicalTree();
  const card = useApplyCard();
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · THE SUMS ARE DONE ONCE" technical="Optimizer · ConstantFolding" evidence="real">
        <PlanTreeMorph from={FOLD_OFF} to={FOLD_ON} progress={morph} box={TREE_BOX} technical={technical} toMarks={MARKS} aria="The plan before and after constants are folded" />
        <ExprRows progress={morph} />
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: "applied", active: false }, pruning: { state: "applied", active: false }, folding: card, reorder: { state: "available", active: false } }} />
      <MeterPanel factory="WHAT THE SCAN IS HANDED" technical="Scan of orders · PushedFilters before and after folding" tag={{ text: "REAL PLANS", tone: "success" }}>
        <Chips progress={morph} />
        <BytesBar value={nodes} total={FOLD_NODES_BEFORE} left={`${done ? FOLD_NODES_AFTER : FOLD_NODES_BEFORE} expression nodes`} right="in the plan's four expressions, counted from the two real plans" shade="var(--success-fill)" />
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { apply } = useApply();
  const morph = useSpan(T.apply, T.moved);
  const nodes = useTransform(morph, [0.2, 0.75], [FOLD_NODES_BEFORE, FOLD_NODES_AFTER], { clamp: true });
  const text = useTransform(nodes, (v): string => `${Math.round(v)} nodes`);
  return (
    <>
      <MiniOverlay label="Expression nodes" value={text} />
      <ControlsOverlay>
        <ApplyControl icon={<Calculator size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} label="Constant folding" />
        <ShowMeLink onClick={apply} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = usePassed([T.moved]) > 0;
  const { released } = useApply();
  const facts: Fact[] = [
    { id: "nodes", label: "Expression nodes", value: done ? FOLD_NODES_AFTER : FOLD_NODES_BEFORE, sub: "counted from the two real plans", better: "lower" },
    { id: "tests", label: "Comparisons the scan was handed", value: done ? NEW_TESTS.length : 0, sub: done ? NEW_TESTS.join(" · ") : "none: not plain column-against-value tests" },
    { id: "bytes", label: "Bytes read", value: "no change", sub: "every row group's price range includes 52.00" },
    { id: "rule", label: "Rules", value: "ConstantFolding", sub: "and BooleanSimplification" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● Constants left in the plan: 60 * 60, 10 * 5 + 2, 'We' || 'st'" },
    { at: released ? T.apply + 100 : undefined, line: "● ConstantFolding computes them once" },
    { at: released ? T.moved : undefined, line: `✓ ${FOLD_NODES_BEFORE} expression nodes → ${FOLD_NODES_AFTER} · ${NEW_TESTS.length} more tests pushed` },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Folding",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "bench", label: "Constants in the plan", at: 0 },
      { id: "apply", label: "Apply the rule", at: T.apply, gate: "apply", soft: true },
      { id: "folded", label: "Folded", at: T.moved },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[4],
};
