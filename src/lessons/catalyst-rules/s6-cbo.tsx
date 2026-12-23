"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim, useSpan } from "@/sim/context";
import { useTransform } from "framer-motion";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { fmtInt } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { PlanTreeMorph } from "../query-engine";
import { PlanBoard, Tag } from "./board";
import { useTechnicalTree } from "./hooks";
import { BytesBar, MeterPanel, ROW } from "./meters";
import { CBO, CBO_SQL, CBO_WRITTEN, firstJoinRows, planFor, type Stats } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { useCatalyst } from "./store";
import { INK, METER, ST, TREE } from "./world";

/* Step 6 · Mechanism — statistics and the cost-based optimizer: join reordering. MODELLED: no real engine plan exists for it. */

const T = { est: 600, reorder0: 1000, reorder1: 2200, end: 2800 } as const;

interface Sheet {
  name: string;
  rows: number;
  /** What the statistics say for each state: a row count, or null when there is none. */
  says: Record<Stats, number | null>;
}
const SHEETS: Sheet[] = [
  { name: "orders", rows: CBO.orders, says: { missing: null, stale: CBO.orders, fresh: CBO.orders } },
  { name: "customers", rows: CBO.customers, says: { missing: null, stale: CBO.customers, fresh: CBO.customers } },
  { name: "vip", rows: CBO.vip, says: { missing: null, stale: CBO.customers, fresh: CBO.vip } },
];

/** One stats sheet (`stats-sheet`): the table's row count as the optimizer sees it, with fresh, stale or missing stamped on it. */
function StatsSheet({ x, sheet, stats }: { x: number; sheet: Sheet; stats: Stats }) {
  const says = sheet.says[stats];
  const stale = says !== null && says !== sheet.rows;
  const tone = says === null ? "neutral" : stale ? "warning" : "success";
  const word = says === null ? "missing" : stale ? "stale" : "fresh";
  const y = METER.y + ROW.cells;
  return (
    <g>
      <rect x={x} y={y} width={186} height={48} rx={4} fill="var(--mat-paper-base)" stroke="var(--mat-paper-edge)" strokeWidth={1} strokeDasharray={says === null ? "4 3" : undefined} />
      <text x={x + 10} y={y + 15} className="font-mono" fontSize={10} fontWeight={700} fill={INK}>
        {sheet.name}
      </text>
      <text x={x + 10} y={y + 33} className="font-mono" fontSize={10} fill={INK} opacity={stale ? 0.55 : 0.85} textDecoration={stale ? "line-through" : undefined}>
        {says === null ? "no row count" : `${fmtInt(says)} rows`}
      </text>
      {stale && (
        <text x={x + 10} y={y + 44} className="font-mono" fontSize={9} fill="var(--warning-text)">
          {`now ${fmtInt(sheet.rows)}`}
        </text>
      )}
      <Tag x={x + 176} y={y + 15} text={word} tone={tone} />
    </g>
  );
}

function Scene() {
  const stats = useCatalyst((s) => s.stats);
  const progress = useSpan(T.reorder0, T.reorder1);
  const rows = useTransform(progress, [0, 1], [CBO.slow, firstJoinRows(stats)]);
  const done = usePassed([T.reorder1]) > 0;
  const technical = useTechnicalTree();
  const to = planFor(stats);
  const fresh = stats === "fresh";
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · WHICH JOIN FIRST?" technical="Optimizer · CostBasedJoinReorder (modelled)" evidence="modelled">
        <PlanTreeMorph from={CBO_WRITTEN} to={to} progress={progress} box={TREE} technical={technical} aria="Three tables joined: as written, and in the order the cost-based optimizer picks with fresh statistics" />
        <text x={TREE.x + 8} y={TREE.y + TREE.h - 8} className="font-mono" fontSize={10} fill="var(--text-secondary)">
          orders is the real table; customers and vip are illustrative
        </text>
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: "applied", active: false }, pruning: { state: "applied", active: false }, folding: { state: "applied", active: false }, reorder: { state: fresh ? "applied" : stats === "missing" ? "blocked" : "available", active: true } }} />
      <MeterPanel factory="WHAT THE OPTIMIZER KNOWS" technical="Table statistics · rowCount per table" tag={{ text: "MODELLED", tone: "warning" }}>
        {SHEETS.map((s, i) => (
          <StatsSheet key={s.name} x={METER.x + 16 + i * 200} sheet={s} stats={stats} />
        ))}
        <BytesBar value={rows} total={CBO.slow} left={`${fmtInt(done ? firstJoinRows(stats) : CBO.slow)} rows through the first join`} right="modelled, not measured" shade={fresh ? "var(--success-fill)" : "var(--info-fill)"} />
        {CBO_SQL.split("\n").map((line, i) => (
          <text key={i} x={METER.x + 16} y={METER.y + ROW.readout + 4 + i * 13} className="font-mono" fontSize={10} fill={INK} opacity={0.85}>
            {line}
          </text>
        ))}
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { player } = useSim();
  const stats = useCatalyst((s) => s.stats);
  const set = useCatalyst((s) => s.set);
  const progress = useSpan(T.reorder0, T.reorder1);
  const rows = useTransform(progress, [0, 1], [CBO.slow, firstJoinRows(stats)]);
  const text = useTransform(rows, (v): string => fmtInt(Math.round(v)));
  const pick = (v: Stats) => {
    player.reset();
    set({ stats: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows through the first join" value={text} />
      <ControlsOverlay>
        <ControlSegmented<Stats> label="Statistics" value={stats} onChange={pick} options={[{ value: "missing", label: "Missing" }, { value: "stale", label: "Stale" }, { value: "fresh", label: "Fresh" }]} />
        <ShowMeLink onClick={() => pick("fresh")}>Run ANALYZE TABLE</ShowMeLink>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const stats = useCatalyst((s) => s.stats);
  const done = usePassed([T.reorder1]) > 0;
  const fresh = stats === "fresh";
  const rows = fresh && done ? CBO.fast : CBO.slow;
  const facts: Fact[] = [
    { id: "rows", label: "Rows through the first join (modelled)", value: fmtInt(rows), sub: fresh ? "orders JOIN vip first" : "orders JOIN customers first", better: "lower" },
    { id: "order", label: "Join order chosen", value: fresh ? "orders, vip, customers" : "orders, customers, vip", sub: fresh ? "the smallest result first" : "the order as written" },
    { id: "stats", label: "Statistics", value: stats, sub: stats === "missing" ? "no row counts: no reorder" : stats === "stale" ? "vip still says 4,000,000 rows" : "ANALYZE TABLE after the load" },
    { id: "rule", label: "Rule", value: "CostBasedJoinReorder", sub: "three or more tables, row counts known" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: "● Joins as written: orders with customers first" },
    { at: T.est, line: stats === "missing" ? "● No row counts: the written order stays" : stats === "stale" ? "● Old row counts: vip looks big, so the written order stays" : "● Row counts known: vip is the smallest table" },
    { at: T.reorder1, line: fresh ? `✓ vip joins first · ${fmtInt(CBO.fast)} rows through the first join` : `✓ ${fmtInt(CBO.slow)} rows through the first join` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Join order",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "written", label: "Joins as written", at: 0 },
      { id: "estimate", label: "Estimate", at: T.est },
      { id: "reorder", label: "Reorder", at: T.reorder0 },
      { id: "result", label: "Result", at: T.reorder1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "stats-sheet", "crate"]), context: [] },
  realNames: REAL_NAMES[6],
};
