"use client";

import { Scissors } from "lucide-react";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSpan } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { COLUMNS, fmtMB } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { PlanTreeMorph, type NodeMarks } from "../query-engine";
import { PlanBoard } from "./board";
import { ApplyControl, useApply, useApplyCard } from "./controls";
import { useBytes, useBytesText, useTechnicalTree } from "./hooks";
import { BytesBar, ColumnTray, MeterPanel, Readouts } from "./meters";
import { bracket, bytesRead, idsOf, OPTIMIZED, PUSHED, READ_COLUMNS, SCAN_OFF, SCAN_ON } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { ST, TREE } from "./world";

/* Step 3 · Mechanism — column pruning: Project nodes keep what the query uses, ReadSchema shrinks, unused compartments stay unread. */

const T = { apply: 700, moved: 2100, tray: 2900, end: 3500 } as const;
const BEFORE = bytesRead(true, false);
const AFTER = bytesRead(true, true);
const OWN = SCAN_ON.facts.pushed.filter((f) => !f.startsWith("IsNotNull"));

const FROM_MARKS: NodeMarks = { [idsOf(PUSHED, "Filter")[0]]: "pushed" };
const TO_MARKS: NodeMarks = {
  [idsOf(OPTIMIZED, "Filter")[0]]: "pushed",
  ...Object.fromEntries(idsOf(OPTIMIZED, "Project").map((id) => [id, "pruned" as const])),
};

function Scene() {
  const morph = useSpan(T.apply, T.moved);
  const tray = useSpan(T.moved, T.tray);
  const bytes = useBytes(tray, BEFORE, AFTER);
  const done = usePassed([T.tray]) > 0;
  const technical = useTechnicalTree();
  const card = useApplyCard();
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · ONLY WHAT'S NEEDED" technical="Optimizer · ColumnPruning" evidence="drawn">
        <PlanTreeMorph from={PUSHED} to={OPTIMIZED} progress={morph} box={TREE} technical={technical} fromMarks={FROM_MARKS} toMarks={TO_MARKS} aria="The plan before and after Project nodes keep only the columns the query uses" />
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: "applied", active: false }, pruning: card, folding: { state: "available", active: false }, reorder: { state: "available", active: false } }} />
      <MeterPanel factory="WHAT THE SCAN READS · ONE ROW GROUP OF THE REAL FILE" technical="Column chunks of the row group the filter keeps" tag={{ text: "REAL FILE", tone: "success" }}>
        <ColumnTray progress={tray} />
        <BytesBar value={bytes} total={bytesRead(false, false)} left={`${fmtMB(done ? AFTER : BEFORE)} read`} right={`${READ_COLUMNS.length} of ${COLUMNS.length} columns, 1 of 3 row groups`} />
        <Readouts
          rows={[
            { label: "PushedFilters", text: bracket(OWN) },
            { label: "ReadSchema", text: done ? SCAN_ON.facts.schema : SCAN_OFF.facts.schema, changed: done },
          ]}
        />
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { apply } = useApply();
  const tray = useSpan(T.moved, T.tray);
  const text = useBytesText(tray, BEFORE, AFTER);
  return (
    <>
      <MiniOverlay label="Bytes read" value={text} />
      <ControlsOverlay>
        <ApplyControl icon={<Scissors size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} label="Column pruning" />
        <ShowMeLink onClick={apply} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const done = usePassed([T.tray]) > 0;
  const { released } = useApply();
  const facts: Fact[] = [
    { id: "read", label: "Bytes read (real file)", value: fmtMB(done ? AFTER : BEFORE), sub: `of ${fmtMB(bytesRead(false, false))}, the whole file`, better: "lower" },
    { id: "cols", label: "Columns read", value: `${done ? READ_COLUMNS.length : COLUMNS.length} of ${COLUMNS.length}`, sub: "ReadSchema in the scan" },
    { id: "unused", label: "Never read", value: done ? COLUMNS.filter((c) => !READ_COLUMNS.includes(c)).join(", ") : "nothing yet", sub: "no part of the query uses them" },
    { id: "rule", label: "Rule", value: "ColumnPruning", sub: "adds Project nodes" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: `● Pushdown applied: ${fmtMB(BEFORE)} read` },
    { at: released ? T.apply + 100 : undefined, line: "● ColumnPruning keeps four of the six columns" },
    { at: released ? T.tray : undefined, line: `✓ order_id and status not read · ${fmtMB(AFTER)} of ${fmtMB(bytesRead(false, false))}` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Pruning",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "bench", label: "Filter pushed", at: 0 },
      { id: "apply", label: "Apply the rule", at: T.apply, gate: "apply", soft: true },
      { id: "moved", label: "Projects added", at: T.moved },
      { id: "tray", label: "Columns dropped", at: T.tray },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "column-compartment", "row-group-tray"]), context: [] },
  realNames: REAL_NAMES[3],
};
