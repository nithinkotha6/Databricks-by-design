"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { ChainBoard, chainState, rcaProgress, STORY } from "../repair-bay";
import { fixedFrom } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useIncident } from "./store";
import { CHAIN_AT, CHAIN_VIEW } from "./world";

/* Step 5 · Fix it: evolve the schema, restart the stream, repair the run. Out of order they fail again; in order each restores part of the factory. */

const ST = CHAIN_VIEW;
const END = 2400;

type Action = "evolve" | "restart" | "repair";

function act(kind: Action) {
  const s = useIncident.getState();
  let { evolved, restarted, repaired } = s;
  let result: string;
  if (kind === "evolve") {
    evolved = true;
    result = `Bronze now accepts ${STORY.newColumn}: restart the stream next`;
  } else if (kind === "restart") {
    if (evolved) {
      restarted = true;
      result = "The stream resumes from its checkpoint: files flow into bronze again";
    } else result = "The stream restarted and failed again: the write is still refused";
  } else if (evolved && restarted) {
    repaired = true;
    result = "Repair run: the failed task and the 4 after it re-run, the rest is kept";
  } else result = "The repair run failed again: the cause is still there";
  s.set({ evolved, restarted, repaired, result, fixed: fixedFrom(evolved, restarted, repaired) });
}

function Scene() {
  const fixed = useIncident((s) => s.fixed);
  const result = useIncident((s) => s.result);
  const evolved = useIncident((s) => s.evolved);
  const repaired = useIncident((s) => s.repaired);
  const states = chainState(fixed);
  const bad = result?.includes("failed again");
  const items: PlateItem[] = [
    ...(fixed.includes("evolve-schema") ? [{ id: "dock", at: [5, 25, 1] as const, dx: -20, dy: 70, ring: "var(--success-text)", factory: ["FILES FLOW AGAIN"], technical: ["stream restarted", `${STORY.newColumn} added to bronze`] }] : evolved ? [{ id: "dock", at: [5, 25, 1] as const, dx: -20, dy: 70, ring: "var(--warning-text)", factory: ["SCHEMA EVOLVED,", "STREAM STILL DOWN"], technical: ["mergeSchema set", "restart the stream"] }] : []),
    ...(repaired ? [{ id: "tower", at: [31.2, 25, 3] as const, dx: -40, dy: 70, ring: "var(--success-text)", factory: ["TOWER RUNS AGAIN"], technical: ["repair run: 5 tasks", "the backfill starts"] }] : []),
    ...(bad ? [{ id: "bad", at: [31.2, 25, 3] as const, dx: -40, dy: 70, ring: "var(--danger-text)", factory: ["FAILED AGAIN:", "THE CAUSE IS STILL THERE"], technical: ["same error as before"] }] : []),
  ];
  return (
    <>
      <World>
        <ChainBoard c={CHAIN_AT[0]} r={CHAIN_AT[1]} h={CHAIN_AT[2]} states={states} />
      </World>
      <AnchoredPlates station={ST} items={items.slice(-2)} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { evolved, restarted, repaired, result } = useIncident((s) => s);
  const set = useIncident((s) => s.set);
  const showMe = () => {
    set({ evolved: false, restarted: false, repaired: false, result: null, fixed: [] });
    act("repair");
    schedule(() => act("evolve"), 1300);
    schedule(() => act("restart"), 2600);
    schedule(() => act("repair"), 3900);
  };
  return (
    <>
      <MiniOverlay label="Last action" value={result ? (result.includes("failed again") ? "failed again" : "done") : "none yet"} />
      <ControlsOverlay>
        <ControlButton onClick={() => act("evolve")} disabled={evolved}>
          1 · Evolve the schema
        </ControlButton>
        <ControlButton onClick={() => act("restart")} disabled={restarted}>
          2 · Restart the stream
        </ControlButton>
        <ControlButton onClick={() => act("repair")} disabled={repaired}>
          3 · Repair the run
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      {result && (
        <p role="status" className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-sm rounded-2 bg-surface-panel p-2 type-body-s text-text-primary shadow-e2">
          {result}
        </p>
      )}
    </>
  );
}

function Panel() {
  const fixed = useIncident((s) => s.fixed);
  const repaired = useIncident((s) => s.repaired);
  const states = chainState(fixed);
  const restored = Object.values(states).filter((s) => s === "restored").length;
  const filled = Object.values(rcaProgress(fixed)).filter((v) => v === "filled").length;
  const facts: Fact[] = [
    { id: "restored", label: "Links restored", value: `${restored} of 4`, sub: "of the four known faults", live: restored < 4 },
    { id: "stream", label: "Stream", value: fixed.includes("evolve-schema") ? "Running" : "Stopped", sub: fixed.includes("evolve-schema") ? "new schema, from its checkpoint" : "the write is refused" },
    { id: "repair", label: "Repair run re-runs", value: repaired ? 5 : "—", unit: repaired ? "tasks" : "", sub: repaired ? "the rest is kept (illustrative)" : "needs the cause fixed first" },
    { id: "rca", label: "RCA fields filled", value: `${filled} of 4`, sub: "filled in as the fixes land" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: "● The chain is on the board: the cause is first" },
    { at: 2, line: fixed.includes("evolve-schema") ? "✓ Schema evolved and the stream restarted: the dock is green" : "● Evolve the schema, then restart the stream" },
    { at: 3, line: repaired ? "✓ Repair run: the tower runs again, the backfill starts" : "● Then repair the run" },
    { at: 4, line: repaired ? "▲ A new fault shows on the board: the backfill crawls" : "● A repair before the cause is fixed fails again" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Repair bay",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The chain", at: 0 },
      { id: "fix", label: "Fix it", at: 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen", "repair-wrench", "receiving-dock", "alarm-bell"]), context: [] },
  realNames: REAL_NAMES[5],
};
