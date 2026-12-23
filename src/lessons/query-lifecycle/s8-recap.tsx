"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { at, QueryPuck, STOP, ZONES, type RoomId } from "../query-engine";
import { Mover, WorkOrderTag } from "../spark-floor";
import { CODE_STAGES } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useQuery } from "./store";
import { OFFICE } from "./world";

/* Step 8 · Recap: the plan leaves the desk for the floor, and the learner drops each idea on the room it belongs to. */

const ST = OFFICE;
const T = { handoff: 300, tag: 380, travel: 1500, recap: 2400, end: 3000 } as const;
const TAGS_OUT = 3;
const ROOMS: readonly RoomId[] = ["parser", "analyzer", "optimizer", "planner", "codegen", "desk"];

const CHIPS: RecapChipRule[] = [
  { id: "parse", label: "SQL text becomes a tree of unresolved names", objectId: "question-card", accepts: ["parser"], keepLabel: true, hint: "Parsing turns the text into a tree. No name is checked yet: that is the first room." },
  { id: "analyze", label: "Names resolved; a typo fails here", objectId: "campus-directory", accepts: ["analyzer"], keepLabel: true, hint: "Names are looked up in the catalog at analysis: find the room with the directory board." },
  { id: "optimize", label: "Rules rewrite the logical plan", objectId: "plan-card", accepts: ["optimizer"], keepLabel: true, hint: "The rules that move filters and drop columns work on the logical plan: the engineering room." },
  { id: "plan", label: "A join strategy is chosen", objectId: "route-marker", accepts: ["planner"], keepLabel: true, hint: "Choosing operators, such as the join strategy, is the physical planner's job: the routing desk." },
  { id: "codegen", label: "A stage fused into one loop", objectId: "workstation", accepts: ["codegen"], keepLabel: true, hint: "Fusing a stage's operators into one generated loop happens in the machine shop." },
  { id: "job", label: "The job leaves for the floor", objectId: "control-booth", accepts: ["desk"], keepLabel: true, hint: "The finished plan goes to the driver's desk, which runs it on the floor as a job." },
];
/** The room each chip belongs to, for "Show me". */
const SHOW_ME: Record<string, RoomId> = { parse: "parser", analyze: "analyzer", optimize: "optimizer", plan: "planner", codegen: "codegen", job: "desk" };
/** Tag a correct drop leaves: [Factory name, Technical name]. */
const TAG: Record<string, [string, string]> = {
  parse: ["TEXT → TREE", "Parser"],
  analyze: ["NAMES CHECKED", "Analyzer"],
  optimize: ["RULES REWRITE", "Optimizer"],
  plan: ["JOIN CHOSEN", "Physical planner"],
  codegen: ["STAGE FUSED", "Whole-stage codegen"],
  job: ["JOB TO FLOOR", "Driver"],
};

const TARGETS: DropTarget[] = ROOMS.map((id) => ({ id, label: id === "desk" ? "The booth desk" : `The ${id} room`, shape: { kind: "rect", rect: silhouette(ST, { ...ZONES[id], h: 1.3 }, 3) } }));

/** Where each room's plate stands: back-row rooms above their wall, front-row rooms below. */
const PLATE: Record<RoomId, { anchor: [number, number, number]; dx: number; dy: number }> = {
  parser: { anchor: at("parser", 3.5, 0, 1.3), dx: -60, dy: -20 },
  analyzer: { anchor: at("analyzer", 3.5, 0, 1.3), dx: -60, dy: -20 },
  optimizer: { anchor: at("optimizer", 3.5, 0, 1.3), dx: -60, dy: -20 },
  planner: { anchor: at("planner", 3.5, 6, 0), dx: -60, dy: 40 },
  codegen: { anchor: at("codegen", 3.5, 6, 0), dx: -60, dy: 40 },
  desk: { anchor: at("desk", 3.5, 6, 0), dx: -60, dy: 40 },
};

const HAND_OFF = [at("desk", 3.1, 1.5, 0.8), [-3.5, 11, 0]] as const;
const EXIT = at("desk", -4.5, 2, 0.2);

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useQuery.getState();
    const chip = CHIPS.find((c) => c.id === chipId);
    if (chip?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useQuery((s) => s.placed);
  const placedAt = useQuery((s) => s.placedAt);
  const picked = useQuery((s) => s.picked);
  const place = usePlace();
  const out = usePassed([T.handoff + 1200]) > 0;
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const items: PlateItem[] = [
    ...placed.flatMap((id): PlateItem[] => {
      const room = placedAt[id] as RoomId | undefined;
      if (!room) return [];
      return [{ id: `placed-${id}`, at: PLATE[room].anchor, dx: PLATE[room].dx, dy: PLATE[room].dy, ring: "var(--success-text)", factory: [TAG[id][0]], technical: [TAG[id][1]] }];
    }),
    ...(out ? [{ id: "floor", at: EXIT, dx: -10, dy: -24, factory: ["TO THE FLOOR", "TASKS NEXT"], technical: ["Spark job", "tasks on executors"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <Mover path={[STOP.desk]} t0={0} t1={1} showBefore>
          <QueryPuck />
        </Mover>
        {Array.from({ length: TAGS_OUT }, (_, i) => (
          <Mover key={i} path={HAND_OFF} t0={T.handoff + i * T.tag} t1={T.handoff + i * T.tag + T.travel} arc={46} showAfter={false}>
            <WorkOrderTag c={0} r={0} state="queued" scale={2.4} hover={false} />
          </Mover>
        ))}
        <CheckRing f={{ ...ZONES.lot, h: 0 }} show={done} pad={0.3} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useQuery.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useQuery((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useQuery.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useQuery((s) => s.placed);
  const picked = useQuery((s) => s.picked);
  const hint = useQuery((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "plans", label: "Plans made", value: 4, sub: "parsed, analyzed, optimized, physical" },
    { id: "stages", label: "Codegen stages", value: CODE_STAGES, sub: "one generated loop each" },
    { id: "tasks", label: "Tasks run so far", value: 0, sub: "they start on the floor next" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.recap]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useQuery.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Office",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "handoff", label: "Hand-off", at: T.handoff },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["query-token", "blueprint-roll", "work-order-tag", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
