"use client";

import { useEffect } from "react";
import { World, Screen } from "@/sim/Stage";
import { useGate, usePassed, useSim } from "@/sim/context";
import { boxFaces, project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BOOTH_DESK, STATIONS, ZONES, bay, schedule, slotOf, slotTop } from "../spark-floor";
import type { StepDef } from "../types";
import { C0, E0, RECAP_TASKS, SLOTS0, slotsOf, unitTasks } from "./data";
import { placeRuns, TaskField } from "./field";
import { PANELS, REAL_NAMES } from "./panels";
import { TaskPile } from "./parts";
import { useDriver } from "./store";
import { hallOf, PILE_AT, ROOF_H } from "./world";

/* Step 7 · Recap — parallelism = min(tasks, slots): drop each name onto the part of the cluster it describes. */

const ST = STATIONS.bays;
const FOREVER = 600_000;
const T = { deal: 400, recap: 1700, end: 2300 } as const;
const RUNNING = Math.min(RECAP_TASKS, SLOTS0);
const WAITING = RECAP_TASKS - RUNNING;
const PLACED = placeRuns(schedule(unitTasks(RECAP_TASKS), SLOTS0), { t0: T.deal, tickMs: FOREVER });
const HALL = hallOf(E0);
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];
const LIFT = 0.55;

const CHIPS: RecapChipRule[] = [
  { id: "driver", label: "Driver", objectId: "control-booth", accepts: ["booth"], keepLabel: true, hint: "The driver is the control booth: it plans, schedules, and tracks." },
  { id: "executor", label: "Executor", objectId: "workstation", accepts: Array.from({ length: E0 }, (_, i) => [`body-${i}-l`, `body-${i}-r`]).flat(), keepLabel: true, hint: "An executor runs on a worker node: the workstation itself, not the bots on top." },
  { id: "core", label: "Core (task slot)", objectId: "worker-bot", accepts: Array.from({ length: E0 }, (_, i) => `pads-${i}`), keepLabel: true, hint: "A core is one worker bot on a pad: it runs one task at a time." },
  { id: "task", label: "Task", objectId: "work-order-tag", accepts: Array.from({ length: SLOTS0 }, (_, g) => `tag-${g}`), keepLabel: true, hint: "A task is a work-order tag. One rides on each busy core." },
  { id: "waiting", label: "Task waiting for a slot", objectId: "work-order-tag", accepts: ["pile"], keepLabel: true, hint: "Tasks with no free slot wait in the driver's queue: the dashed tags on the booth roof." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { driver: "booth", executor: "body-0-l", core: "pads-1", task: "tag-5", waiting: "pile" };

const slotsPoint = (g: number) => {
  const { bay: b, core } = slotOf(g, C0);
  return slotTop(b, core, LIFT);
};
const TARGETS: DropTarget[] = [
  { id: "booth", label: "The control booth", shape: { kind: "rect", rect: silhouette(ST, ZONES.booth) } },
  { id: "pile", label: "The task queue on the booth", shape: { kind: "rect", rect: silhouette(ST, { c0: PILE_AT[0] - 0.3, c1: PILE_AT[0] + 0.3, r0: PILE_AT[1] - 0.3, r1: PILE_AT[1] + 0.3, h: ROOF_H + 0.35 }, 8) } },
  ...[0, 2, 1, 3].flatMap((i): DropTarget[] => {
    const faces = boxFaces(ST, bay(i));
    return [
      { id: `body-${i}-l`, label: `Workstation ${i + 1}`, shape: { kind: "poly", points: faces.left } },
      { id: `body-${i}-r`, label: `Workstation ${i + 1}`, shape: { kind: "poly", points: faces.right } },
      { id: `pads-${i}`, label: `The cores of workstation ${i + 1}`, shape: { kind: "poly", points: faces.top } },
    ];
  }),
  ...Array.from({ length: SLOTS0 }, (_, g): DropTarget => {
    const [c, r, h] = slotsPoint(g);
    return { id: `tag-${g}`, label: `Task ${g + 1}`, shape: { kind: "circle", c: project(ST, c, r, h), r: 5 } };
  }),
];

/** The object each placed chip names: its plate. */
const NAMED: Record<string, PlateItem> = ((): Record<string, PlateItem> => {
  const b = bay(0);
  return {
    driver: { id: "driver", at: BOOTH_TOP, dx: -190, dy: -30, ring: "var(--success-text)", factory: ["DRIVER"], technical: ["Driver", "plans · schedules · tracks"] },
    executor: { id: "executor", at: [(b.c0 + b.c1) / 2, (b.r0 + b.r1) / 2, b.h], dx: -150, dy: -52, ring: "var(--success-text)", factory: ["EXECUTOR"], technical: ["Executor", "one per worker node"] },
    core: { id: "core", at: slotTop(3, 2, 0.3), dx: -150, dy: 44, ring: "var(--success-text)", factory: ["CORE · TASK SLOT"], technical: ["Core", "one task at a time"] },
    task: { id: "task", at: slotTop(2, 4, LIFT), dx: 20, dy: -34, ring: "var(--success-text)", factory: ["TASK"], technical: ["Task", "runs on one slot"] },
    waiting: { id: "waiting", at: [PILE_AT[0], PILE_AT[1], ROOF_H + 0.3], dx: 20, dy: -40, ring: "var(--success-text)", factory: [`${WAITING} TASKS WAITING`], technical: ["Queued tasks", `${WAITING} wait for a free slot`] },
  };
})();

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useDriver.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useDriver((s) => s.placed);
  const picked = useDriver((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <TaskPile count={WAITING} />
        <TaskField placed={PLACED} cores={C0} slots={SLOTS0} lagMs={22} lift={LIFT} />
        <CheckRing f={HALL} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map((id) => NAMED[id])} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useDriver.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useDriver((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useDriver.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useDriver((s) => s.placed);
  const picked = useDriver((s) => s.picked);
  const hint = useDriver((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "slots", label: "Task slots", value: slotsOf(E0, C0), sub: `${E0} workers × ${C0} cores` },
    { id: "tasks", label: "Tasks in the stage", value: RECAP_TASKS, sub: "illustrative" },
    { id: "par", label: "Running at once", value: RUNNING, sub: `min(${RECAP_TASKS}, ${SLOTS0}) = ${RUNNING} · ${WAITING} wait for the next round` },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.recap - 100, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useDriver.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Cluster",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "deal", label: "Deal", at: T.deal },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "workstation", "worker-bot", "work-order-tag"]), context: [] },
  realNames: REAL_NAMES[7],
};
