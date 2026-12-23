"use client";

import { useSim, usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { ResultCard } from "./cards";
import { Hall } from "./hall";
import { BVS, BVS_ROWS, CYCLE, FILE_ROWS, LEAD, RUNS, type TrayPlan } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream, type RunAs } from "./store";
import { ST, stopAt } from "./world";

/* Step 1 · Setup — the same plan on one big tray (batch) or on a numbered tray per file (streaming); the real run's two results are identical. */

const T = { end: 14000, result: LEAD + 5 * CYCLE } as const;

const traysOf = (run: RunAs): TrayPlan[] =>
  run === "batch" ? [{ n: 0, rows: BVS_ROWS, t0: LEAD, label: "ALL", crates: 4 }] : RUNS.default.map((b, i) => ({ n: b.id, rows: b.rows, t0: LEAD + i * CYCLE, crates: i === 0 ? 4 : 0 }));

const doneAt = (run: RunAs) => (run === "batch" ? LEAD + CYCLE : LEAD + 5 * CYCLE);

function Scene() {
  const run = useStream((s) => s.run);
  const done = usePassed([doneAt(run)]) > 0;
  const items: PlateItem[] = [
    { id: "gate", at: stopAt("gate", 1.3), dx: -150, dy: 78, factory: run === "batch" ? ["GATE OPENS ONCE", "FOR ALL THE ROWS"] : ["GATE OPENS PER TRIGGER", "ONE NEW TRAY EACH TIME"], technical: run === "batch" ? ["One batch", "all rows"] : ["Trigger", "one micro-batch per trigger"] },
    { id: "line", at: stopAt("line1", 1.3), dx: 20, dy: -58, factory: ["THE SAME PLAN", "ON EVERY TRAY"], technical: ["Same query", "batch or streaming"] },
    { id: "sink", at: stopAt("sink", 0.8), dx: -50, dy: 84, factory: ["SILVER TABLE", "THE RESULT LANDS HERE"], technical: ["contoso.silver.orders", "Delta table (sink)"] },
  ];
  return (
    <>
      <World>
        <Hall key={run} trays={traysOf(run)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <ResultCard run={run} done={done} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const run = useStream((s) => s.run);
  const set = useStream((s) => s.set);
  const restart = (r: RunAs) => {
    player.reset();
    set({ run: r });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Trays released" value={run === "batch" ? "1 · all 120 rows" : `${RUNS.default.length} · ${FILE_ROWS} rows each`} />
      <ControlsOverlay>
        <ControlSegmented<RunAs>
          label="Run as"
          value={run}
          onChange={restart}
          options={[
            { value: "batch", label: "Batch" },
            { value: "streaming", label: "Streaming" },
          ]}
        />
        <ControlButton onClick={() => restart(run)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const run = useStream((s) => s.run);
  const facts: Fact[] = [
    { id: "query", label: "Query", value: "The same", sub: run === "batch" ? "spark.read: a table that is complete" : "spark.readStream: a table that keeps growing" },
    { id: "trays", label: "Trays run", value: run === "batch" ? 1 : RUNS.default.length, sub: run === "batch" ? `all ${BVS_ROWS} rows at once` : `${FILE_ROWS} rows each, one per file` },
    { id: "result", label: "Result rows", value: BVS.streamingRows.length, sub: "one per region, in both runs (real)" },
    { id: "same", label: "Batch vs stream", value: BVS.identical ? "Identical" : "Different", sub: "orders and revenue, every region" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, LEAD, T.result]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Same query",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "query", label: "Same query", at: 0 },
      { id: "run", label: "Run", at: LEAD },
      { id: "result", label: "Result", at: T.result },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "batch-tray", "trigger-gate", "table-bay"]), context: [] },
  realNames: REAL_NAMES[1],
};
