"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BAYS, GraphOverlay, LotBase, PANEL, PIPELINE_GRAPH, SpecSheet, STRIP } from "../pipeline-line";
import { AT, SPEC_LINES, ST } from "./lot";
import { DECLARED, HAND_STEPS, UPDATE_ROWS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePipe } from "./store";

/* Step 8 · Recap — the platform owns orchestration, state and compute: drop each idea on the part of the line it names. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "spec", label: "You write the dataset definitions", objectId: "spec-sheet", keepLabel: true, accepts: ["sheet"], hint: "The definitions are the pipeline's source code: they live on the spec sheet." },
  { id: "graph", label: "The graph is inferred from table references", objectId: "dependency-arrow", keepLabel: true, accepts: ["arrow"], hint: "The platform reads the references and draws the arrow: look between bronze and silver." },
  { id: "state", label: "The platform keeps the checkpoints", objectId: "intake-hopper", keepLabel: true, accepts: ["bronze"], hint: "A checkpoint belongs to a streaming table: bronze is the first one on the line." },
  { id: "retry", label: "A failed flow is retried; what reads it is skipped", objectId: "table-bay", keepLabel: true, accepts: ["silver"], hint: "In the break-it step silver was the flow that failed: it is retried, and gold, which reads it, is skipped." },
  { id: "mv", label: "A materialized view is kept equal to its query", objectId: "display-case", keepLabel: true, accepts: ["gold"], hint: "A materialized view sits in a display case: gold is the one on this line." },
  { id: "update", label: "An update walks initializing to completed", objectId: "update-strip", keepLabel: true, accepts: ["strip"], hint: "The update's states are the segments of the strip above the line." },
  { id: "log", label: "The event log records every step", objectId: "event-roll", keepLabel: true, accepts: ["roll"], hint: "The event log is printed by the event roll at the control panel." },
  { id: "compute", label: "The platform provisions the compute", objectId: "cluster-hall", keepLabel: true, accepts: ["panel"], hint: "The control panel is where the update, its compute and its log are watched." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { spec: "sheet", graph: "arrow", state: "bronze", retry: "silver", mv: "gold", update: "strip", log: "roll", compute: "panel" };

const face = (f: Footprint): [number, number][] => [[f.c0, f.r0], [f.c1, f.r0], [f.c1, f.r1], [f.c0, f.r1]].map(([c, r]) => project(ST, c as number, r as number, f.h) as [number, number]);
const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });

const TARGETS: DropTarget[] = [
  { id: "sheet", label: "The spec sheet", shape: { kind: "rect", rect: silhouette(ST, { c0: 2.4, c1: 5.6, r0: 2.4, r1: 5, h: 7 }) } },
  { id: "arrow", label: "The dependency arrow between bronze and silver", shape: { kind: "poly", points: face({ c0: 18, c1: 26, r0: 14, r1: 16, h: 2.4 }) } },
  { id: "bronze", label: "The bronze streaming table", shape: { kind: "rect", rect: silhouette(ST, { ...BAYS.bronze, h: 1.4 }) } },
  { id: "silver", label: "The silver streaming table", shape: { kind: "rect", rect: silhouette(ST, { ...BAYS.silver, h: 1.4 }) } },
  { id: "gold", label: "The gold materialized view", shape: { kind: "rect", rect: silhouette(ST, { ...BAYS.gold, h: 2.2 }) } },
  { id: "strip", label: "The update strip", shape: { kind: "poly", points: [project(ST, STRIP.c0, STRIP.r, 2.6), project(ST, STRIP.c1, STRIP.r, 2.6), project(ST, STRIP.c1, STRIP.r, 4.8), project(ST, STRIP.c0, STRIP.r, 4.8)] as [number, number][] } },
  { id: "roll", label: "The event roll", shape: { kind: "rect", rect: silhouette(ST, around(AT.roll[0], AT.roll[1], 0.9, 0.9, 5)) } },
  { id: "panel", label: "The control panel", shape: { kind: "rect", rect: silhouette(ST, { ...PANEL, h: 1.8 }) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "spec":
      return { id, at: AT.spec, dx: 100, dy: -5, ring, factory: ["YOU WRITE THIS", "DATASET DEFINITIONS"], technical: ["Source code", "SQL or Python definitions"] };
    case "graph":
      return { id, at: [22, 15, 2.4], dx: -120, dy: -75, ring, factory: ["THE GRAPH IS INFERRED", "FROM TABLE REFERENCES"], technical: ["Dependency graph", "from the table references"] };
    case "state":
      return { id, at: AT.bronze, dx: -150, dy: 100, ring, factory: ["CHECKPOINTS", "THE PLATFORM'S"], technical: ["Streaming checkpoints", "managed by the pipeline"] };
    case "retry":
      return { id, at: AT.silver, dx: -230, dy: 105, ring, factory: ["RETRIED, THEN SKIPS GOLD", "THE FAILURE STAYS CONTAINED"], technical: ["Flow retries", "downstream flows SKIPPED"] };
    case "mv":
      return { id, at: AT.gold, dx: 10, dy: 105, ring, factory: ["EQUAL TO ITS QUERY", "REFRESHED BY THE UPDATE"], technical: ["Materialized view", "refreshed, incrementally when it can"] };
    case "update":
      return { id, at: AT.strip, dx: -150, dy: 22, ring, factory: ["THE UPDATE'S STATES", "INITIALIZING → COMPLETED"], technical: ["update_progress", "INITIALIZING … COMPLETED"] };
    case "log":
      return { id, at: AT.roll, dx: -10, dy: 60, ring, factory: ["THE EVENT LOG", "EVERY STEP, ONE ROW EACH"], technical: ["Pipeline event log", "one row per event"] };
    default:
      return { id, at: AT.panel, dx: 40, dy: 70, ring, factory: ["COMPUTE", "PROVISIONED BY THE PLATFORM"], technical: ["Pipeline compute", "not a step you write"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = usePipe.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = usePipe((s) => s.placed);
  const picked = usePipe((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map(named);
  return (
    <>
      <World>
        <LotBase progress={{ bronze: 1, silver: 1, gold: 1 }} view belt="stopped" rows={UPDATE_ROWS} printed={done ? 1 : 0.4} caption="modelled rows · placeholder values" phase={done ? "completed" : "idle"} />
        <SpecSheet title="orders_pipeline" lines={SPEC_LINES} state="deployed" />
        <GraphOverlay graph={PIPELINE_GRAPH} progress={1} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => usePipe.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = usePipe((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !usePipe.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id] ?? ""), 500 + i * 600));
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
  const placed = usePipe((s) => s.placed);
  const picked = usePipe((s) => s.picked);
  const hint = usePipe((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "you", label: "You write", value: `${DECLARED} definitions`, sub: "what each dataset is" },
    { id: "platform", label: "The platform owns", value: "Orchestration · state · compute", sub: "graph, order, checkpoints, retries" },
    { id: "steps", label: "Hand-written steps · modelled", value: `${HAND_STEPS} → 0`, sub: "the runbook of step 1 (illustrative)", better: "lower" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => usePipe.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Recap",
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
  legend: { focal: legendFromDictionary(["spec-sheet", "dependency-arrow", "display-case", "update-strip", "event-roll"]), context: [] },
  realNames: REAL_NAMES[8],
};
