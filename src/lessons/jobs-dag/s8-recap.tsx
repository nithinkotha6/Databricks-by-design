"use client";

import { useEffect } from "react";
import { useGate, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, useTimedLog } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard, RUN_IF_ORDER } from "../dispatch-tower";
import { GRAPH_RUN, NIGHT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { aboveBoard, belowBoard, DAG, FramePlates, K, Scaled, ST, ticketAt, type FramePlate } from "./scene";
import { useJobs } from "./store";

/* Step 8 · Recap: the DAG is the contract: drop each idea on the task it describes. */

const T = { end: 1500, recap: 800 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "par", label: "Runs side by side with ingest_landing", objectId: "dispatch-ticket", keepLabel: true, accepts: ["extract_api"], hint: "Look for the task with no arrow from ingest_landing: it starts with the run." },
  { id: "pipe", label: "A pipeline task: the pipeline's own compute", objectId: "dispatch-ticket", keepLabel: true, accepts: ["ingest_landing"], hint: "A pipeline task updates a declarative pipeline: it is the one with the pipeline icon at the start." },
  { id: "waits", label: "Waits for both upstream tasks", objectId: "dependency-arrow", keepLabel: true, accepts: ["bronze_to_silver"], hint: "Two arrows point at this task: it starts when both of them have finished." },
  { id: "value", label: "Sets the task value rows_rejected", objectId: "value-tag", keepLabel: true, accepts: ["dq_check"], hint: "A notebook sets a task value with dbutils.jobs.taskValues.set: dq_check counts the rejected rows." },
  { id: "route", label: "Routes the run: true or false", objectId: "branch-switch", keepLabel: true, accepts: ["check_rejects"], hint: "The If/else condition task carries the switch glyph." },
  { id: "each", label: "Runs once per region", objectId: "fan-out-rack", keepLabel: true, accepts: ["silver_to_gold"], hint: "The task drawn as a stack of tickets is the For each." },
  { id: "none", label: "Run if None failed: runs after either branch", objectId: "dispatch-ticket", keepLabel: true, accepts: ["notify"], hint: "It is the last task, and its arrows carry the Run if tag." },
];
const SHOW_ME: Record<string, string> = { par: "extract_api", pipe: "ingest_landing", waits: "bronze_to_silver", value: "dq_check", route: "check_rejects", each: "silver_to_gold", none: "notify" };
const KEYS = Object.values(SHOW_ME);
const LABEL: Record<string, string> = { extract_api: "extract_api", ingest_landing: "ingest_landing", bronze_to_silver: "bronze_to_silver", dq_check: "dq_check", check_rejects: "check_rejects", silver_to_gold: "silver_to_gold", notify: "notify" };
const EDGES = NIGHT.tasks.reduce((n, t) => n + t.dependsOn.length, 0);

/** The plate a correct drop leaves on its task: [factory, technical]. */
const NAMED: Record<string, { factory: string[]; technical: string[] }> = {
  par: { factory: ["NO ARROW BETWEEN", "THEY RUN TOGETHER"], technical: ["no depends_on", "parallel branch"] },
  pipe: { factory: ["PIPELINE TASK", "ITS OWN COMPUTE"], technical: ["pipeline_task", "pipeline compute"] },
  waits: { factory: ["WAITS FOR BOTH", "ALL SUCCEEDED"], technical: ["two depends_on", "run if All succeeded"] },
  value: { factory: ["SETS THE VALUE", "FOR LATER TASKS"], technical: ["taskValues.set", "rows_rejected"] },
  route: { factory: ["IF / ELSE", "TRUE OR FALSE"], technical: ["condition_task", "outcome true | false"] },
  each: { factory: ["FOR EACH", "ONCE PER REGION"], technical: ["for_each_task", "inputs · concurrency"] },
  none: { factory: ["RUN IF: NONE FAILED", "AFTER EITHER BRANCH"], technical: ["run_if NONE_FAILED", "a dependency ran"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useJobs.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useJobs((s) => s.placed);
  const picked = useJobs((s) => s.picked);
  const placedAt = useJobs((s) => s.placedAt);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const targets: DropTarget[] = KEYS.map((k) => {
    const [x, y] = ticketAt(ST, NIGHT, k);
    return { id: k, label: `The task ${LABEL[k]}`, shape: { kind: "rect", rect: [x - 46 * K, y - 22 * K, x + 46 * K, y + 22 * K] } };
  });
  const items: FramePlate[] = placed.map((id, i) => {
    const target = placedAt[id] ?? SHOW_ME[id];
    const below = i % 2 === 1;
    return { id, at: ticketAt(ST, NIGHT, target), dx: target === "notify" ? -210 : -60, dy: below ? belowBoard(NIGHT, target) + (i % 4 === 3 ? 44 : 0) : aboveBoard(NIGHT, target) - (i % 4 === 2 ? 44 : 0), ring: "var(--success-text)", ...NAMED[id] };
  });
  return (
    <>
      <World>
        <Scaled>
          <DagBoard {...DAG} job={NIGHT} at={{ run: GRAPH_RUN, t: GRAPH_RUN.endSec + 1 }} />
        </Scaled>
      </World>
      <FramePlates items={items} />
      <Screen>
        <RecapDropLayer targets={targets} picked={picked} onPick={(chip) => useJobs.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useJobs((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useJobs.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id] ?? ""), 500 + i * 600));
  return (
    <>
      <MiniOverlay label="Recap" value={`${placed.length} of ${CHIPS.length} placed`} />
      <ControlsOverlay>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const placed = useJobs((s) => s.placed);
  const picked = useJobs((s) => s.picked);
  const hint = useJobs((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "tasks", label: "Tasks in the DAG", value: NIGHT.tasks.length, sub: "contoso-nightly (illustrative)" },
    { id: "edges", label: "Dependencies", value: EDGES, sub: "each one an arrow" },
    { id: "runif", label: "Run if options", value: RUN_IF_ORDER.length, sub: "All succeeded is the default" },
  ];
  const log = useTimedLog("s8", [
    { at: 1, line: "● The finished board: nine tasks and their arrows" },
    { at: T.recap, line: "● Drop each idea on the task it describes" },
    ...(placed.length === CHIPS.length ? [{ at: T.recap + 1, line: "✓ The DAG is the contract" }] : []),
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      log={log}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useJobs.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "The contract",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "settle", label: "Settle", at: 0 },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-board", "dispatch-ticket", "dependency-arrow", "branch-switch", "fan-out-rack"]), context: [] },
  realNames: REAL_NAMES[8],
};
