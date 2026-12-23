"use client";

import { useEffect } from "react";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useGate, useSim } from "@/sim/context";
import { W } from "@/sim/iso";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { auditLine, CCTV_SPOTS, frameAt, impactOf, info, lineageNode, useMark, type BoardRow, type LineageNodeId } from "../security-office";
import { AUDIT_EVENTS, AUDIT_RETENTION } from "./data";
import { centerOf, HOPS, lineShape, nodeRect, segPoints, SEGMENTS, ST } from "./graph";
import { PANELS, REAL_NAMES } from "./panels";
import { useLineage } from "./store";
import { TapeBoard, tapeRect } from "./tape";

/* Step 8 · Recap — lineage for impact, audit for accountability: drop each idea onto the part of the genealogy it describes. */

const T = { recap: 900, end: 1400 } as const;

const THREADS = SEGMENTS.filter((s) => s.edge <= 3);
/** The lit assets downstream of the change: where "On the impact path" can land. */
const LIT: LineageNodeId[] = ["t_silver_orders", "t_gold_revenue", "v_revenue_daily", "dash_revenue", ...impactOf("t_bronze_orders").filter((id) => id.startsWith("nb_") || id.startsWith("pl_") || id.startsWith("job_"))];

const CHIPS: RecapChipRule[] = [
  { id: "table", label: "Table lineage", objectId: "lineage-thread", accepts: THREADS.map((s) => `thread-${s.key}`), keepLabel: true, hint: "Table lineage is a dotted thread between two tables (or a table and the work that ran): drop it on one of the threads." },
  { id: "column", label: "Column lineage", objectId: "column-compartment", accepts: HOPS.map((_, i) => `col-${i}`), keepLabel: true, hint: "Column lineage links one column to another: use the thread between the two highlighted columns." },
  { id: "impact", label: "On the impact path", objectId: "table-bay", accepts: LIT.map((id) => `node-${id}`), keepLabel: true, hint: "The impact path is everything downstream of the change: drop it on a lit table, the view, the dashboard or the work that ran." },
  { id: "outside", label: "Needs Enable lineage", objectId: "report-screen", accepts: ["powerbi"], keepLabel: true, hint: "The dashed Power BI report is not captured by the runtime on its own: it needs Enable lineage on its connection, or a manual entry." },
  { id: "audit", label: "Who did what, and when", objectId: "cctv", accepts: CCTV_SPOTS.map((_, i) => `cctv-${i}`), keepLabel: true, hint: "The camera is the audit trail: it records who did what, and when." },
  { id: "system", label: "Queryable system tables", objectId: "records-board", accepts: ["board"], keepLabel: true, hint: "Lineage and audit rows both land in system tables: the records board prints them." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { table: "thread-0a", column: "col-1", impact: "node-t_gold_revenue", outside: "powerbi", audit: "cctv-0", system: "board" };
/** What a correct drop leaves: a check mark whose hover card reads [Factory name, Technical name]. */
const TAG: Record<string, [string, string]> = {
  table: ["LINEAGE THREAD", "table lineage"],
  column: ["COLUMN THREAD", "column lineage"],
  impact: ["IMPACT PATH", "downstream"],
  outside: ["OPT-IN", "external lineage: Enable lineage"],
  audit: ["AUDIT TRAIL", "system.access.audit"],
  system: ["SYSTEM TABLES", "system.access.*"],
};

/** The tape of this step: where it hangs and how big it is (the Scene draws it, the drop target covers it). */
const BOARD = { max: 4, width: 392, dx: -150, dy: -110 } as const;

const TARGETS: DropTarget[] = [
  ...LIT.map((id) => ({ id: `node-${id}`, label: lineageNode(id)?.label ?? id, shape: { kind: "rect", rect: nodeRect(id) } as const })),
  { id: "powerbi", label: "The Power BI report", shape: { kind: "rect", rect: nodeRect("powerbi", 12) } },
  { id: "board", label: "The records board", shape: { kind: "rect", rect: tapeRect(BOARD) } },
  ...CCTV_SPOTS.map(([c, r], i): DropTarget => ({ id: `cctv-${i}`, label: `Camera ${i + 1}`, shape: { kind: "circle", c: frameAt(ST, c, r, 1.1), r: 22 } })),
  ...THREADS.map((s): DropTarget => ({ id: `thread-${s.key}`, label: `Thread ${s.key}`, shape: lineShape(...segPoints(s)) })),
  ...HOPS.map((h, i): DropTarget => ({ id: `col-${i}`, label: `Column thread ${i + 1}`, shape: lineShape(...h.points) })),
];

/** A world point on each target, where its check mark stands. */
function anchorOf(target: string): readonly [number, number, number] {
  if (target.startsWith("node-")) return centerOf(target.slice(5) as LineageNodeId);
  if (target === "powerbi") return centerOf("powerbi");
  if (target.startsWith("cctv-")) return [...CCTV_SPOTS[Number(target.slice(5))], 1.4];
  if (target.startsWith("col-")) {
    const [a, b] = HOPS[Number(target.slice(4))].points;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1];
  }
  const s = THREADS.find((x) => `thread-${x.key}` === target) ?? THREADS[0];
  const [a, b] = segPoints(s);
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1];
}

/** A correct drop: a green check on the target, with the chip's names in its hover card. */
function Mark({ id, target }: { id: string; target: string }) {
  const { px } = useMark();
  const [c, r, h] = anchorOf(target);
  const [x, y] = W(c, r, h + 0.5);
  const chip = CHIPS.find((k) => k.id === id);
  if (!chip) return null;
  return (
    <Hoverable info={info(chip.objectId, TAG[id][0], TAG[id][1], `Placed: ${chip.label}`)}>
      <g>
        <circle cx={x} cy={y} r={px(8)} fill="var(--success-fill)" stroke="#fff" strokeWidth={1.5} />
        <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={px(10)} fontWeight={700} fill="#fff">
          ✓
        </text>
      </g>
    </Hoverable>
  );
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useLineage.getState();
    const chip = CHIPS.find((c) => c.id === chipId);
    if (chip?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const TAPE: BoardRow[] = AUDIT_EVENTS.map((e, i): BoardRow => ({ id: `a${i}`, text: auditLine(e.row), tone: e.denied ? "denied" : "ok" })).reverse();

function Scene() {
  const placed = useLineage((s) => s.placed);
  const placedAt = useLineage((s) => s.placedAt);
  const picked = useLineage((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  return (
    <>
      <World>
        <TapeBoard
          rows={TAPE}
          title="system.access.audit"
          caption="shape from the docs; values are placeholders"
          max={BOARD.max}
          width={BOARD.width}
          dx={BOARD.dx}
          dy={BOARD.dy}
          badge={placed.includes("system") ? "system tables" : undefined}
        />
        {placed.map((id) => (placedAt[id] && placedAt[id] !== "board" ? <Mark key={id} id={id} target={placedAt[id]} /> : null))}
      </World>
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useLineage.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useLineage((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useLineage.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useLineage((s) => s.placed);
  const picked = useLineage((s) => s.picked);
  const hint = useLineage((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "lineage", label: "Lineage records", value: "2 system tables", sub: "table_lineage and column_lineage" },
    { id: "audit", label: "Audit records", value: "system.access.audit", sub: "who, what, when, and the response" },
    { id: "keep", label: "Kept by default", value: AUDIT_RETENTION, sub: "rolling window in the system tables" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useLineage.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Genealogy",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "graph", label: "The graph", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["lineage-thread", "report-screen", "cctv", "records-board", "table-bay"]), context: [] },
  realNames: REAL_NAMES[8],
};
