"use client";

import { useSim } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { LotBase, PIPELINE_MODES, SpecSheet, type PhaseId } from "../pipeline-line";
import { MeterCard, type MeterRow } from "./cards";
import { AT, SPEC_LINES, ST, useTick } from "./lot";
import { CHANGED_ROWS, fmtHours, fmtMin, fmtRows, INTERVAL_SEC, SILVER_ROWS, tradeoff, UPDATE_MIN } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe, type RefreshPick, type RunMode, type RunsPerDay } from "./store";

/* Step 7 · Trade-off — triggered vs continuous (docs), incremental vs full refresh (docs); the meters are MODELLED from illustrative inputs. */

const WINDOWS: readonly (readonly [number, number])[] = [
  [600, 4600],
  [6800, 10800],
];
const T = { end: 11800, first: 600 } as const;
const FILES = ["orders_0900.parquet", "orders_1000.parquet", "orders_1100.parquet"].map((name) => ({ name }));

/** The strip's phase and whether the flows run at tick `now`: a triggered pipeline works in bounded updates, a continuous one never stops. */
function stateAt(mode: RunMode, now: number): { phase: PhaseId | "idle"; running: boolean } {
  if (mode === "continuous") return now < T.first ? { phase: "idle", running: false } : { phase: "running", running: true };
  for (const [a, b] of WINDOWS) {
    if (now < a || now >= b) continue;
    const f = (now - a) / (b - a);
    return f < 0.2 ? { phase: "initializing", running: false } : f < 0.35 ? { phase: "setting-up-tables", running: false } : f < 0.9 ? { phase: "running", running: true } : { phase: "completed", running: false };
  }
  return { phase: "idle", running: false };
}

function useModel() {
  const mode = usePipe((s) => s.mode);
  const runs = usePipe((s) => s.runs);
  const refresh = usePipe((s) => s.refresh);
  return { mode, runs, refresh, m: tradeoff(mode, runs, refresh) };
}

function Scene() {
  const { mode, refresh } = useModel();
  const now = useTick(100);
  const { phase, running } = stateAt(mode, now);
  const computeOn = mode === "continuous" ? now >= T.first : phase !== "idle";
  const items: PlateItem[] = [
    mode === "continuous"
      ? { id: "compute", at: AT.panel, dx: 40, dy: -34, ring: "var(--warning-text)", factory: [computeOn ? "COMPUTE: ALWAYS ON" : "COMPUTE: STARTING", "RUNS UNTIL YOU STOP IT"], technical: ["Continuous · processing-time trigger", "pipelines.trigger.interval"] }
      : { id: "compute", at: AT.panel, dx: 40, dy: -34, ring: computeOn ? "var(--warning-text)" : undefined, factory: [computeOn ? "COMPUTE: ON" : "COMPUTE: OFF", computeOn ? "STOPS WHEN THE UPDATE ENDS" : "UNTIL THE NEXT UPDATE"], technical: ["Triggered · AvailableNow", computeOn ? "runs only for the update" : "no cluster between updates"] },
    refresh === "incremental"
      ? { id: "refresh", at: AT.gold, dx: -10, dy: -66, ring: "var(--info-text)", factory: ["GOLD REFRESH: INCREMENTAL", "ONLY WHAT CHANGED"], technical: ["incremental refresh", "changes only (when possible)"] }
      : { id: "refresh", at: AT.gold, dx: -10, dy: -66, ring: "var(--info-text)", factory: ["GOLD REFRESH: FULL", "EVERYTHING AGAIN"], technical: ["full refresh", "recomputes the whole result"] },
  ];
  return (
    <>
      <World>
        <LotBase
          progress={{ bronze: 1, silver: 1, gold: 1 }}
          belt={running ? "running" : "stopped"}
          hoppers={running ? "filling" : "idle"}
          caseState={running ? "refreshing" : "fresh"}
          caseRefresh={refresh}
          files={FILES}
          active={running}
          roll={false}
          phase={phase}
        />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <MeterScreen />
      </Screen>
    </>
  );
}

function MeterScreen() {
  const { mode, runs, refresh, m } = useModel();
  const rows: MeterRow[] = [
    { id: "compute", label: "Compute on per day · modelled", value: fmtHours(m.computeHours), frac: m.computeHours / 24, note: mode === "continuous" ? "an always-running cluster" : `${runs} runs × ${UPDATE_MIN} min (illustrative), then it stops` },
    { id: "age", label: "Average data age · modelled", value: fmtMin(m.freshnessMin), frac: m.freshnessMin / 190, note: mode === "continuous" ? `a micro-batch every ${INTERVAL_SEC} s (illustrative)` : "half the gap between runs, plus the update" },
    { id: "rows", label: "Gold refresh, rows read · modelled", value: fmtRows(m.rows), frac: m.rows / SILVER_ROWS, note: refresh === "incremental" ? `only the ${fmtRows(CHANGED_ROWS)} new rows (illustrative)` : `all ${fmtRows(SILVER_ROWS)} silver rows (illustrative)` },
  ];
  return (
    <Callout rect={[52, 485, 412, 735]}>
      <MeterCard title="WHAT IT COSTS · MODELLED, NOT MEASURED" rows={rows} />
    </Callout>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { mode, runs, refresh, m } = useModel();
  const set = usePipe((s) => s.set);
  const apply = (patch: { mode?: RunMode; runs?: RunsPerDay; refresh?: RefreshPick }) => {
    const cur = usePipe.getState();
    player.reset();
    set({ mode: cur.mode, runs: cur.runs, refresh: cur.refresh, ...patch });
    player.play();
  };
  const showMe = () => {
    apply({ mode: "triggered", runs: "24", refresh: "incremental" });
    schedule(() => apply({ runs: "4" }), 1500);
    schedule(() => apply({ runs: "96" }), 3000);
    schedule(() => apply({ mode: "continuous" }), 4500);
    schedule(() => apply({ refresh: "full" }), 6000);
  };
  return (
    <>
      <MiniOverlay label="Compute on per day · modelled" value={fmtHours(m.computeHours)} />
      <ControlsOverlay>
        <ControlSegmented<RunMode>
          label="Pipeline mode"
          value={mode}
          onChange={(v) => apply({ mode: v })}
          options={[
            { value: "triggered", label: "Triggered" },
            { value: "continuous", label: "Continuous" },
          ]}
        />
        <ControlSegmented<RunsPerDay>
          label={mode === "triggered" ? "Triggered runs per day" : "Runs per day (triggered only)"}
          value={runs}
          onChange={(v) => apply({ runs: v })}
          options={[
            { value: "4", label: "4" },
            { value: "24", label: "24" },
            { value: "96", label: "96" },
          ]}
        />
        <ControlSegmented<RefreshPick>
          label="Gold refresh"
          value={refresh}
          onChange={(v) => apply({ refresh: v })}
          options={[
            { value: "incremental", label: "Incremental" },
            { value: "full", label: "Full" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, runs, refresh, m } = useModel();
  const docs = PIPELINE_MODES[mode];
  const facts: Fact[] = [
    { id: "mode", label: "Mode", value: docs.label, sub: docs.stops },
    { id: "best", label: "Docs: best for", value: mode === "triggered" ? "10 min to daily" : "10 s to minutes", sub: mode === "triggered" ? "hourly or daily too" : "an always-on cluster costs more" },
    { id: "compute", label: "Compute on per day · modelled", value: fmtHours(m.computeHours), sub: mode === "triggered" ? `${runs} runs a day` : "always running", better: "lower" },
    { id: "refresh", label: "Gold refresh · modelled", value: `${fmtRows(m.rows)} rows`, sub: refresh === "incremental" ? "incremental" : "full recompute", better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: T.first, line: mode === "triggered" ? "● Triggered: the update runs, then the cluster stops" : "● Continuous: the update never stops" },
    { at: 4600, line: refresh === "incremental" ? "● Gold: incremental refresh reads only what changed (modelled)" : "● Gold: full refresh recomputes everything (modelled)" },
    { at: T.end - 800, line: "✓ Same data either way: the trade is cost against freshness" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Modes",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "update", label: "First update", at: T.first },
      { id: "gap", label: "Between updates", at: 4600 },
      { id: "second", label: "Second update", at: 6800 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["update-strip", "display-case", "conveyor-belt", "intake-hopper"]), context: [] },
  realNames: REAL_NAMES[7],
};
