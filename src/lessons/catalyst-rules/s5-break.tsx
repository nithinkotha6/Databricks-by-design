"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim, useSpan } from "@/sim/context";
import { Screen } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { fmtMB } from "../ledger-room/artifacts";
import { MigPanel } from "../migration/panel";
import { PlanTree } from "../query-engine";
import { PlanBoard } from "./board";
import { useBytes, useTechnicalTree } from "./hooks";
import { BytesBar, FilesStrip, MeterPanel, Readouts, Slip } from "./meters";
import { bracket, BREAK, bytesOf, idsOf, LIVE, LIVE_BYTES, type BreakColumn, type Written } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { RuleRack } from "./rack";
import { useCatalyst } from "./store";
import { cardRects, ST, TREE } from "./world";

/* Step 5 · Break it — a function on the filter column: the scan is not handed the test and the log's statistics cannot skip files. */

const T = { try: 500, slip: 1700, end: 2300 } as const;

function useCase() {
  const column = useCatalyst((s) => s.column);
  const written = useCatalyst((s) => s.written);
  const c = BREAK[column][written];
  const read = LIVE.length - c.skipped.length;
  const bytes = LIVE_BYTES - bytesOf(c.skipped);
  return { column, written, c, read, bytes };
}

function Scene() {
  const { column, written, c, read, bytes } = useCase();
  const progress = useSpan(T.try, T.slip);
  const value = useBytes(progress, LIVE_BYTES, bytes);
  const settled = usePassed([T.slip]) > 0;
  const technical = useTechnicalTree();
  const filter = idsOf(c.tree, "Filter")[0];
  const scan = idsOf(c.tree, "Relation")[0];
  const rects = cardRects([c.tree], c.tree);
  const blocked = written === "function";
  return (
    <Screen>
      <PlanBoard factory="ENGINEERING ROOM · TRY TO PUSH THE FILTER" technical="Optimizer · PushDownPredicates vs the scan" evidence={c.real ? "real" : "modelled"}>
        <PlanTree key={`${column}-${written}`} root={c.tree} box={TREE} technical={technical} highlight={[filter]} marks={blocked ? undefined : { [filter]: "pushed" }} aria={`The plan for ${c.sql}`} />
        <Slip from={rects.get(filter)!} to={rects.get(scan)!} t0={T.try} t1={T.slip} bounce={blocked} factory="FILTER SLIP" technical="PushedFilters" />
        <text x={TREE.x + 8} y={TREE.y + TREE.h - 8} className="font-mono" fontSize={10.5} fontWeight={700} fill="var(--text-secondary)">
          {c.sql}
        </text>
      </PlanBoard>
      <RuleRack cards={{ pushdown: { state: blocked && settled ? "blocked" : "available", active: true }, pruning: { state: "available", active: false }, folding: { state: "available", active: false }, reorder: { state: "available", active: false } }} />
      <MeterPanel factory="WHAT THE LOG LETS THE SCAN SKIP" technical="Delta per-file min/max statistics vs the filter" tag={c.real ? { text: "REAL PLAN · REAL STATS", tone: "success" } : { text: "MODELLED PLAN · REAL STATS", tone: "warning" }}>
        <FilesStrip skipped={settled ? c.skipped : []} what={`${LIVE.length} live files of contoso.silver.orders: a file is skipped when min and max rule the filter out`} />
        <BytesBar value={value} total={LIVE_BYTES} left={`${fmtMB(settled ? bytes : LIVE_BYTES)} read`} right={`${settled ? read : LIVE.length} of ${LIVE.length} files · of ${fmtMB(LIVE_BYTES)} whole table`} />
        <Readouts
          rows={[
            { label: "PushedFilters", text: `plain:    ${bracket(BREAK[column].plain.pushed)}`, changed: !blocked },
            { label: "", text: `function: ${bracket(BREAK[column].function.pushed)}`, changed: blocked },
          ]}
        />
      </MeterPanel>
    </Screen>
  );
}

function Overlays() {
  const { player } = useSim();
  const { column, written, read } = useCase();
  const set = useCatalyst((s) => s.set);
  const run = (next: { column: BreakColumn; written: Written }) => {
    player.reset();
    set(next);
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Files read" value={`${read} of ${LIVE.length}`} />
      <ControlsOverlay>
        <ControlSegmented<BreakColumn> label="Filter column" value={column} onChange={(v) => run({ column: v, written })} options={[{ value: "status", label: "status" }, { value: "order_ts", label: "order_ts" }]} />
        <ControlSegmented<Written> label="Written as" value={written} onChange={(v) => run({ column, written: v })} options={[{ value: "plain", label: "Plain" }, { value: "function", label: "In a function" }]} />
        <ShowMeLink onClick={() => run({ column: "order_ts", written: "function" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { column, written, c, read, bytes } = useCase();
  const settled = usePassed([T.slip]) > 0;
  const pushed = c.pushed.some((f) => !f.startsWith("IsNotNull"));
  const facts: Fact[] = [
    { id: "pushed", label: "The test is in PushedFilters", value: pushed ? "yes" : "no", sub: c.sql },
    { id: "files", label: "Files read (real statistics)", value: `${settled ? read : LIVE.length} of ${LIVE.length}`, sub: column === "status" ? "status runs delivered to shipped in every file" : "min and max of order_ts per file", better: "lower" },
    { id: "bytes", label: "Bytes read", value: fmtMB(settled ? bytes : LIVE_BYTES), sub: `of ${fmtMB(LIVE_BYTES)} in the live table`, better: "lower" },
    { id: "plan", label: "Plan shown", value: c.real ? "real engine output" : "modelled", sub: c.real ? "captured from open-source Spark" : "same shape as the real status plan" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: `● ${c.sql}` },
    { at: T.try + 100, line: written === "plain" ? "● The scan is handed the test" : "● The scan cannot be handed the test" },
    { at: T.slip, line: written === "plain" ? `✓ ${read} of ${LIVE.length} files read` : "✓ The answer is the same; the skipping is lost" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Break it",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "filter", label: "Filter on the column", at: 0 },
      { id: "try", label: "Hand it to the scan", at: T.try },
      { id: "result", label: "Result", at: T.slip },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["plan-card", "rule-card", "packing-slip", "crate"]), context: [] },
  realNames: REAL_NAMES[5],
};
