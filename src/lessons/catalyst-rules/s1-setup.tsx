"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { fmtMB } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { PlanTreeMorph, type NodeMarks } from "../query-engine";
import { PlanBoard } from "./board";
import { useBytes, useBytesText, useProgress, useTechnicalTree } from "./hooks";
import { BytesBar, MeterPanel, ReadGrid, Readouts } from "./meters";
import { bracket, bytesRead, FILE_BYTES, idsOf, NAIVE, OPTIMIZED, SCAN_OFF, SCAN_ON } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { useCatalyst } from "./store";
import { ST, TREE } from "./world";

/* Step 1 · Setup — a naive plan: the real plan with ten rules switched off, then with the default rules (both real engine output). */

const T = { m0: 400, m1: 1900, end: 2600 } as const;
const AFTER = bytesRead(true, true);

const MARKS: NodeMarks = {
  [idsOf(OPTIMIZED, "Filter")[0]]: "pushed",
  ...Object.fromEntries(idsOf(OPTIMIZED, "Project").map((id) => [id, "pruned" as const])),
};

function Scene() {
  const on = useCatalyst((s) => s.rules) === "on";
  const progress = useProgress(on, T.m0, T.m1);
  const bytes = useBytes(progress, FILE_BYTES, AFTER);
  const passed = usePassed([T.m1]) > 0;
  const done = on && passed;
  const technical = useTechnicalTree();
  const scan = on ? SCAN_ON.facts : SCAN_OFF.facts;
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · THE PLAN ON THE BENCH" technical="Optimizer · optimized logical plan" evidence="real">
        <PlanTreeMorph from={NAIVE} to={OPTIMIZED} progress={progress} box={TREE} technical={technical} toMarks={MARKS} aria="The logical plan of the orders and customers query: with the rules off, then with the default rules" />
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: on ? "applied" : "available" }, pruning: { state: on ? "applied" : "available" } }} />
      <MeterPanel factory="WHAT THE SCAN READS · THE REAL ORDERS FILE" technical="Scan of the real orders file · 3 row groups × 6 columns" tag={{ text: "REAL FILE", tone: "success" }}>
        <ReadGrid progress={progress} />
        <BytesBar value={bytes} total={FILE_BYTES} left={`${fmtMB(done ? AFTER : FILE_BYTES)} read`} right={`of ${fmtMB(FILE_BYTES)}, the whole file`} />
        <Readouts
          rows={[
            { label: "PushedFilters", text: bracket(scan.pushed), changed: on },
            { label: "ReadSchema", text: scan.schema, changed: on },
          ]}
        />
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { player } = useSim();
  const rules = useCatalyst((s) => s.rules);
  const set = useCatalyst((s) => s.set);
  const progress = useProgress(rules === "on", T.m0, T.m1);
  const text = useBytesText(progress, FILE_BYTES, AFTER);
  const pick = (v: "off" | "on") => {
    player.reset();
    set({ rules: v });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Bytes read" value={text} />
      <ControlsOverlay>
        <ControlSegmented<"off" | "on"> label="Catalyst's rules" value={rules} onChange={pick} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ShowMeLink onClick={() => pick("on")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const on = useCatalyst((s) => s.rules) === "on";
  const scan = on ? SCAN_ON.facts : SCAN_OFF.facts;
  const facts: Fact[] = [
    { id: "read", label: "Bytes read (real file)", value: fmtMB(on ? AFTER : FILE_BYTES), sub: `of ${fmtMB(FILE_BYTES)}, the whole file`, better: "lower" },
    { id: "cols", label: "Columns read", value: `${scan.columns.length} of 6`, sub: "ReadSchema in the scan" },
    { id: "pushed", label: "Tests handed to the scan", value: scan.pushed.length, sub: "PushedFilters" },
    { id: "rules", label: "Rules switched off", value: on ? "none" : "10", sub: "spark.sql.optimizer.excludedRules" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● Naive plan: ten rules switched off" },
    { at: on ? T.m0 : undefined, line: "● Rules switched on: Catalyst rewrites the tree" },
    { at: on ? T.m1 : undefined, line: `✓ ${fmtMB(FILE_BYTES)} read → ${fmtMB(AFTER)} read` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Rulebook",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "naive", label: "Naive plan", at: 0 },
      { id: "rules", label: "Rules on", at: T.m0 },
      { id: "optimized", label: "Optimized", at: T.m1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "packing-slip", "row-group-tray"]), context: [] },
  realNames: REAL_NAMES[1],
};
