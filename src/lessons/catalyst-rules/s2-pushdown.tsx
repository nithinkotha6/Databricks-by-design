"use client";

import { Funnel } from "lucide-react";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSpan } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { fmtMB } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { PlanTreeMorph, type NodeMarks } from "../query-engine";
import { PlanBoard } from "./board";
import { ApplyControl, useApply, useApplyCard } from "./controls";
import { useBytes, useBytesText, useTechnicalTree } from "./hooks";
import { BytesBar, GroupTrays, MeterPanel, Readouts, Slip } from "./meters";
import { bracket, bytesRead, FILE_BYTES, GROUPS, idsOf, NAIVE, PUSHED, SCAN_OFF, SCAN_ON } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { cardRects, ST, TREE } from "./world";

/* Step 2 · Mechanism — predicate pushdown: the filter moves down to the scan, the scan is handed the test, row groups are skipped. */

const T = { apply: 700, moved: 2100, told: 2900, end: 3500 } as const;
const AFTER = bytesRead(true, false);
/** The query's own tests; the `IsNotNull` checks beside them come from a different rule. */
const OWN = SCAN_ON.facts.pushed.filter((f) => !f.startsWith("IsNotNull"));
const SKIPPED = GROUPS.filter((g) => g.skipped).length;

const RECTS = cardRects([NAIVE, PUSHED], PUSHED);
const FILTER = idsOf(PUSHED, "Filter")[0];
const SCAN = idsOf(PUSHED, "Relation")[0];
const MARKS: NodeMarks = { [FILTER]: "pushed", [SCAN]: "skipped" };

function Scene() {
  const morph = useSpan(T.apply, T.moved);
  const scanned = useSpan(T.moved, T.told);
  const bytes = useBytes(scanned, FILE_BYTES, AFTER);
  const told = usePassed([T.told]) > 0;
  const technical = useTechnicalTree();
  const card = useApplyCard();
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · THE FILTER MOVES DOWN" technical="Optimizer · PushDownPredicates" evidence="real">
        <PlanTreeMorph from={NAIVE} to={PUSHED} progress={morph} box={TREE} technical={technical} toMarks={MARKS} aria="The plan before and after the filter is pushed below the join" />
        <Slip from={RECTS.get(FILTER)!} to={RECTS.get(SCAN)!} t0={T.moved} t1={T.told} factory="FILTER SLIP" technical="PushedFilters" />
      </PlanBoard>
      <RuleRack cards={{ pushdown: card, pruning: { state: "available", active: false }, folding: { state: "available", active: false }, reorder: { state: "available", active: false } }} />
      <MeterPanel factory="WHAT THE SCAN READS · THE REAL ORDERS FILE" technical="Row groups of the real orders file vs the pushed filter" tag={{ text: "REAL FILE", tone: "success" }}>
        <GroupTrays progress={scanned} />
        <BytesBar value={bytes} total={FILE_BYTES} left={`${fmtMB(told ? AFTER : FILE_BYTES)} read`} right={`of ${fmtMB(FILE_BYTES)}, the whole file`} />
        <Readouts
          rows={[
            { label: "PushedFilters", text: told ? bracket(OWN) : bracket(SCAN_OFF.facts.pushed), changed: told },
            { label: "ReadSchema", text: SCAN_OFF.facts.schema },
          ]}
        />
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { apply } = useApply();
  const scanned = useSpan(T.moved, T.told);
  const text = useBytesText(scanned, FILE_BYTES, AFTER);
  return (
    <>
      <MiniOverlay label="Bytes read" value={text} />
      <ControlsOverlay>
        <ApplyControl icon={<Funnel size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />} label="Predicate pushdown" />
        <ShowMeLink onClick={apply} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const told = usePassed([T.told]) > 0;
  const { released } = useApply();
  const facts: Fact[] = [
    { id: "read", label: "Bytes read (real file)", value: fmtMB(told ? AFTER : FILE_BYTES), sub: `of ${fmtMB(FILE_BYTES)}, the whole file`, better: "lower" },
    { id: "groups", label: "Row groups read", value: `${told ? GROUPS.length - SKIPPED : GROUPS.length} of ${GROUPS.length}`, sub: "footer min and max vs the filter" },
    { id: "pushed", label: "Tests the scan was handed", value: told ? OWN.length : 0, sub: "order_ts and region, besides IsNotNull" },
    { id: "rule", label: "Rule", value: "PushDownPredicates", sub: "logical optimization" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● Filter above the join: every order is joined first" },
    { at: released ? T.apply + 100 : undefined, line: "● PushDownPredicates moves the filter to the scan" },
    { at: released ? T.told : undefined, line: `✓ ${SKIPPED} of ${GROUPS.length} row groups skipped · ${fmtMB(AFTER)} of ${fmtMB(FILE_BYTES)}` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Pushdown",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "bench", label: "Naive plan", at: 0 },
      { id: "apply", label: "Apply the rule", at: T.apply, gate: "apply", soft: true },
      { id: "moved", label: "Filter moved", at: T.moved },
      { id: "told", label: "Scan told", at: T.told },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "row-group-tray", "packing-slip"]), context: [] },
  realNames: REAL_NAMES[2],
};
