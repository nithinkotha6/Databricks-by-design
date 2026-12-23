"use client";

import { Screen, World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, learnerEvent, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BlueprintRoll, BOOTH_DESK } from "../spark-floor";
import { PANELS, REAL_NAMES } from "./panels";
import { blockedReason, planNodes, SLOTS, type Op } from "./plan";
import { PlanCard } from "./parts";
import { useJobs } from "./store";
import { IDLE_STATION } from "./world";

/* Step 2 · Mechanism: each transformation the learner chains adds a node to the blueprint; the floor stays still. */

const ST = IDLE_STATION;
const T = { end: 2400 } as const;
const BUTTONS: Array<{ op: Op; label: string }> = [
  { op: "filter", label: "filter" },
  { op: "select", label: "select" },
  { op: "join", label: "join" },
  { op: "groupBy", label: "groupBy" },
];

function Scene() {
  const chain = useJobs((s) => s.chain);
  const nodes = planNodes(chain);
  const items: PlateItem[] = [
    { id: "blueprint", at: [BOOTH_DESK[0], BOOTH_DESK[1], BOOTH_DESK[2] + 0.2], dx: 34, dy: -22, factory: ["BLUEPRINT", `${nodes.length} NODES`], technical: ["query plan", `${nodes.length} nodes · 0 run`] },
    { id: "slots", at: [14, 12.3, 0], dx: -96, dy: 8, factory: ["32 SLOTS", "ALL IDLE"], technical: ["4 workers × 8 cores", "0 tasks"] },
  ];
  return (
    <>
      <World>
        <BlueprintRoll c={BOOTH_DESK[0]} r={BOOTH_DESK[1]} h={BOOTH_DESK[2]} scale={1.2 + 0.12 * nodes.length} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <PlanCard nodes={nodes} status="nothing has run" />
      </Screen>
    </>
  );
}

function Overlays() {
  const chain = useJobs((s) => s.chain);
  const set = useJobs((s) => s.set);
  return (
    <>
      <MiniOverlay label="Tasks run" value="0" />
      <ControlsOverlay>
        {BUTTONS.map(({ op, label }) => {
          const why = blockedReason(chain, op);
          return (
            <ControlButton key={op} onClick={() => set({ chain: [...chain, op] })} disabled={!!why} title={why ?? undefined}>
              .{label}()
            </ControlButton>
          );
        })}
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const chain = useJobs((s) => s.chain);
  const nodes = planNodes(chain);
  const facts: Fact[] = [
    { id: "nodes", label: "Blueprint nodes", value: nodes.length, sub: `read + ${chain.length} ${chain.length === 1 ? "step" : "steps"} chained` },
    { id: "tasks", label: "Tasks run", value: 0, sub: "still nothing running" },
    { id: "rows", label: "Rows read", value: 0, sub: "contoso.silver.orders" },
    { id: "slots", label: "Slots busy", value: `0 of ${SLOTS}`, sub: "4 workers × 8 cores" },
  ];
  const extra = nodes.slice(1).map((n, i) => learnerEvent(`c${i}`, "info", `● Added: ${n.factory} · still 0 tasks run`));
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[0]} extra={extra} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Booth",
  script: { duration: T.end, speeds: [1, 2], beats: [{ id: "open", label: "Blueprint", at: 0 }] },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "blueprint-roll", "workstation", "worker-bot", "sorting-hub"]), context: [] },
  realNames: REAL_NAMES[2],
};
