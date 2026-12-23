"use client";

import { usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BlueprintRoll, BOOTH_DESK } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { planNodes, SLOTS, type Op } from "./plan";
import { PlanCard } from "./parts";
import { useJobs } from "./store";
import { IDLE_STATION } from "./world";

/* Step 1 · Setup: writing code draws a blueprint and moves nothing on the floor. */

const ST = IDLE_STATION;
const T = { l1: 1400, l2: 3000, l3: 4600, end: 6400 } as const;
const BASE_LINES = 3;
const EXTRA: Op[] = ["join", "groupBy"];

/** The chain the notebook holds: filter and select, then the lines the learner added. */
function useLines() {
  const lines = useJobs((s) => s.lines);
  const typed = usePassed([T.l1, T.l2, T.l3]);
  const chain: Op[] = ["filter", "select", ...EXTRA.slice(0, lines)];
  const nodes = planNodes(chain);
  const shown = Math.min(nodes.length, typed + lines);
  return { lines, typed, nodes: nodes.slice(0, shown), shown };
}

function Scene() {
  const { shown, nodes } = useLines();
  const items: PlateItem[] = [
    { id: "blueprint", at: [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.2], dx: 34, dy: -22, factory: ["BLUEPRINT", `${shown} NODES`], technical: ["query plan", `${shown} nodes · 0 run`] },
    { id: "slots", at: [14, 12.3, 0], dx: -96, dy: 8, factory: ["32 SLOTS", "ALL IDLE"], technical: ["4 workers × 8 cores", "0 tasks"] },
  ];
  return (
    <>
      <World>
        <BlueprintRoll c={BOOTH_DESK[0]} r={BOOTH_DESK[1]} h={BOOTH_DESK[2]} scale={1.2 + 0.12 * shown} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanCard nodes={nodes} status="nothing has run" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { lines, typed } = useLines();
  const set = useJobs((s) => s.set);
  const wait = typed < BASE_LINES;
  const full = lines >= EXTRA.length;
  return (
    <>
      <MiniOverlay label="Tasks run" value="0" />
      <ControlsOverlay>
        <ControlButton onClick={() => set({ lines: lines + 1 })} disabled={wait || full} title={wait ? "Wait for the first three lines" : full ? "That is a long enough notebook" : undefined}>
          Write another line
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lines, nodes, shown } = useLines();
  const facts: Fact[] = [
    { id: "nodes", label: "Blueprint nodes", value: shown, sub: "one per line of code", live: shown < BASE_LINES },
    { id: "tasks", label: "Tasks run", value: 0, sub: "nothing is running" },
    { id: "rows", label: "Rows read", value: 0, sub: "contoso.silver.orders" },
    { id: "slots", label: "Slots busy", value: `0 of ${SLOTS}`, sub: "4 workers × 8 cores" },
  ];
  const extra = nodes.slice(BASE_LINES).map((n, i) => learnerEvent(`l${i}`, "info", `● Line ${BASE_LINES + i + 1}: ${n.factory} added · still 0 tasks run`));
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, T.l1, T.l2, T.l3, T.l3 + 600]} extra={lines > 0 ? extra : []} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Booth",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "open", label: "Notebook", at: 0 },
      { id: "line1", label: "Line 1", at: T.l1 },
      { id: "line2", label: "Line 2", at: T.l2 },
      { id: "line3", label: "Line 3", at: T.l3 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "blueprint-roll", "workstation", "worker-bot", "sorting-hub"]), context: [] },
  realNames: REAL_NAMES[1],
};
