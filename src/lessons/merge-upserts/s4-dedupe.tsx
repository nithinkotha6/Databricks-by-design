"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { usePassedEach } from "../change-desk";
import { s4Round } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { FUNNEL_AT, planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge, type Onoff } from "./store";
import { DESK_PT } from "./s1-setup";

/* Step 4 · Fix it — deduplicate to the latest sequence per key before the MERGE (the funnel); with it off the desk jams again. */

const ST = VIEW;
const END = Math.max(...[true, false].map((d) => planRounds([s4Round(d)])[0].end));
const OPTIONS: Array<{ value: Onoff; label: string }> = [
  { value: "on", label: "Funnel on" },
  { value: "off", label: "Funnel off" },
];

function useRun() {
  const dedupe = useMerge((s) => s.dedupe);
  const rounds = [s4Round(dedupe === "on")];
  const plans = planRounds(rounds);
  return { dedupe, rounds, plans, view: useRunView(rounds, plans) };
}

function Scene() {
  const { dedupe, rounds, plans, view } = useRun();
  const dropped = plans[0].slips.find((s) => s.dest === "funnel");
  const [met, ended] = usePassedEach([dropped?.meet ?? Infinity, plans[0].end - 300]);
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: ["RECONCILIATION DESK"], technical: ["MERGE INTO", "contoso.silver.orders"] },
    ...(dedupe === "on"
      ? [{ id: "funnel", at: [FUNNEL_AT[0], FUNNEL_AT[1], 1.7] as const, dx: -20, dy: -80, ring: met ? "var(--success-text)" : undefined, factory: met ? ["OLDER TWIN DROPPED", "ONE SLIP PER KEY"] : ["DEDUP FUNNEL"], technical: ["row_number() OVER (PARTITION BY order_id", "ORDER BY seq DESC) = 1"] } satisfies PlateItem]
      : []),
    ...(view.desk === "jammed" ? [{ id: "jam", at: DESK_PT, dx: 40, dy: -150, ring: "var(--danger-text)", factory: ["TWO SLIPS FOR ONE CARD", "THE DESK JAMS"], technical: ["DELTA_MULTIPLE_SOURCE_ROW_", "MATCHING_TARGET_ROW_IN_MERGE"] } satisfies PlateItem] : []),
    ...(dedupe === "on" && ended ? [{ id: "ok", at: DESK_PT, dx: 40, dy: -150, ring: "var(--success-text)", factory: ["MERGE COMMITTED"], technical: ["one source row per key", "MERGE succeeds"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RunWorld rounds={rounds} plans={plans} view={view} funnel={dedupe === "on"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { dedupe, view } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Onoff) => {
    player.reset();
    set({ dedupe: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="MERGE" value={view.desk === "jammed" ? "FAILED" : view.ended[0] ? "committed" : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Onoff> label="What-if · Dedupe first" value={dedupe} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(dedupe)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { dedupe, rounds, plans, view } = useRun();
  const r = rounds[0].result;
  const jam = view.desk === "jammed";
  const ended = view.ended[0];
  const dropped = plans[0].slips.filter((s) => s.dest === "funnel").length;
  const facts: Fact[] = [
    { id: "in", label: "Slips in the batch", value: rounds[0].batch.length, unit: "slips", sub: "two for #3 (seq 3 and 4)" },
    { id: "drop", label: "Dropped by the funnel", value: dedupe === "on" ? dropped : 0, unit: dropped === 1 ? "slip" : "slips", sub: dedupe === "on" ? "the older twin of #3" : "funnel is off" },
    { id: "result", label: "MERGE result", value: jam ? "Failed" : ended ? "Committed" : "—", sub: jam ? "multiple source rows matched" : "one slip per card", live: !jam && !ended },
    { id: "rows", label: "Rows written", value: jam ? 0 : ended ? r.metrics.numTargetRowsInserted + r.metrics.numTargetRowsUpdated + r.metrics.numTargetRowsDeleted : "—", sub: "inserted, updated, deleted", better: "higher" },
  ];
  const log = useTimedLog("s4", [
    { at: plans[0].slips[0].emit, line: `● ${rounds[0].batch.length} slips ride the belt` },
    { at: dedupe === "on" ? plans[0].slips.find((s) => s.dest === "funnel")?.meet : undefined, line: "✓ The funnel keeps #3 seq 4 and drops seq 3" },
    { at: plans[0].merge, line: "● The desk compares the slips with the cards" },
    { at: jam ? plans[0].merge + 300 : plans[0].end - 300, line: jam ? "✕ Two slips for one card: the desk jams" : "✓ MERGE committed" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Funnel",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slips", label: "Slips arrive", at: 500 },
      { id: "funnel", label: "Funnel", at: planRounds([s4Round(true)])[0].slips.find((s) => s.dest === "funnel")?.meet ?? 3000 },
      { id: "match", label: "Desk matches", at: planRounds([s4Round(true)])[0].merge },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["merge-point", "change-slip", "reconciliation-desk", "record"]), context: [] },
  realNames: REAL_NAMES[4],
};
