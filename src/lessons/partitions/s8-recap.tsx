"use client";

import { useEffect } from "react";
import { Crate } from "@/sim/primitives/objects";
import { CheckRing } from "@/sim/primitives/plates";
import { project } from "@/sim/iso";
import { useGate, usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { BAY_H, PAD_SCALE, PartitionRoom, Pallet, queueSlot, slotOf, slotTop, STATIONS, ZONES, MB } from "../spark-floor";
import { RECAP_BUSY } from "./base";
import { CORES_PER_WORKER, DEFAULT_PLAN, SLOTS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { QueueLine } from "./parts";
import { usePartitions } from "./store";

/* Step 8 · Recap — drop each idea on the object it names: partition, task, slot, shuffle, table partition. */

const ST = STATIONS.bays;
const T = { open: 0, recap: 800, end: 1300 } as const;
const ROOM = { c0: 4.5, c1: 8.0, r0: 8.0, r1: 11.2, h: 0 } as const;
const QUEUED = Array.from({ length: 6 }, () => 15 * MB);

const CHIPS: RecapChipRule[] = [
  { id: "partition", label: "Spark partition", objectId: "pallet", accepts: ["pallet-q1", "pallet-q4", "pallet-g2", "pallet-g11", "pallet-g19"], keepLabel: true, hint: "A Spark partition is a pallet: the slice of data one task works on." },
  { id: "task", label: "Task", objectId: "work-order-tag", accepts: ["tag-q0", "tag-q2", "tag-q5"], keepLabel: true, hint: "A task is the work order that rides on a pallet: drop it on a tag." },
  { id: "slot", label: "Slot (core)", objectId: "worker-bot", accepts: ["slot-0", "slot-3", "slot-6"], keepLabel: true, hint: "A slot is one core: a bot that runs one task at a time. These bots are free." },
  { id: "shuffle", label: "Shuffle", objectId: "sorting-hub", accepts: ["hub"], keepLabel: true, hint: "A shuffle regroups rows between stages: that is the sorting hub." },
  { id: "table", label: "Table partition", objectId: "partition-room", accepts: ["room"], keepLabel: true, hint: "A table partition is a folder in storage: the room in the yard, not a pallet." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { partition: "pallet-q1", task: "tag-q0", slot: "slot-3", shuffle: "hub", table: "room" };
/** The name a correct drop leaves on its object: [Factory, Technical]. */
const NAME: Record<string, [string, string]> = {
  partition: ["PALLET", "partition"],
  task: ["WORK ORDER", "task"],
  slot: ["FREE SLOT", "slot (core)"],
  shuffle: ["SORTING HUB", "shuffle"],
  table: ["ROOM", "table partition"],
};
/** World anchor of each placed name's plate. */
const ANCHOR: Record<string, { at: [number, number, number]; dx: number; dy: number }> = {
  partition: { at: [...queueSlot(1), 0.3], dx: 34, dy: -22 },
  task: { at: [...queueSlot(2), 0.6], dx: -150, dy: -22 },
  slot: { at: slotTop(3, 3, 0.3), dx: 18, dy: 14 },
  shuffle: { at: [19.25, 11.5, 1.9], dx: -40, dy: -30 },
  table: { at: [6.25, 9.6, 0.4], dx: -30, dy: -36 },
};

const ptOf = (c: number, r: number, h: number) => project(ST, c, r, h);
const circle = (id: string, label: string, c: number, r: number, h: number, rad = 9): DropTarget => ({ id, label, shape: { kind: "circle", c: ptOf(c, r, h), r: rad } });
const pad = (g: number, h: number): [number, number, number] => {
  const { bay, core } = slotOf(g, CORES_PER_WORKER);
  return slotTop(bay, core, h - BAY_H);
};

const TARGETS: DropTarget[] = [
  { id: "hub", label: "The sorting hub", shape: { kind: "rect", rect: silhouette(ST, ZONES.hub, 4) } },
  { id: "room", label: "The partition room", shape: { kind: "rect", rect: silhouette(ST, ROOM, 4) } },
  ...[1, 4].map((q) => circle(`pallet-q${q}`, `Queued pallet ${q + 1}`, queueSlot(q)[0], queueSlot(q)[1], 0.15, 10)),
  ...[2, 11, 19].map((g) => circle(`pallet-g${g}`, `Pallet on slot ${g + 1}`, ...(pad(g, BAY_H + 0.12) as [number, number, number]), 7)),
  ...[0, 2, 5].map((q) => circle(`tag-q${q}`, `Work order on queued pallet ${q + 1}`, queueSlot(q)[0], queueSlot(q)[1], 0.62, 7)),
  ...[0, 3, 6].map((k) => circle(`slot-${k}`, `Free slot ${k + 1}`, ...(slotTop(3, k, 0.15) as [number, number, number]), 7)),
];

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = usePartitions.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = usePartitions((s) => s.placed);
  const picked = usePartitions((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = CHIPS.filter((c) => placed.includes(c.id)).map((c) => ({ id: c.id, at: ANCHOR[c.id].at, dx: ANCHOR[c.id].dx, dy: ANCHOR[c.id].dy, factory: [NAME[c.id][0]], technical: [NAME[c.id][1]], ring: "var(--success-text)" }));
  return (
    <>
      <World>
        <PartitionRoom f={ROOM} label="region=West" />
        {[0, 1, 2].map((k) => (
          <Crate key={k} c={ROOM.c0 + 0.3 + k * 1.0} r={ROOM.r0 + 0.9} layer="silver" size={0.8} />
        ))}
        <QueueLine bytes={QUEUED} started={0} tags />
        {Array.from({ length: RECAP_BUSY }, (_, g) => {
          const { bay, core } = slotOf(g, CORES_PER_WORKER);
          const [c, r] = slotTop(bay, core);
          return <Pallet key={g} c={c} r={r} h={BAY_H} size="medium" scale={PAD_SCALE} state="running" hover={false} />;
        })}
        <CheckRing f={ZONES.bays} show={done} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => usePartitions.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = usePartitions((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !usePartitions.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = usePartitions((s) => s.placed);
  const picked = usePartitions((s) => s.picked);
  const hint = usePartitions((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "parts", label: "Input partitions of the orders table", value: DEFAULT_PLAN.tasks, sub: "11 files on 32 cores, default settings" },
    { id: "waves", label: "Waves on 32 slots", value: DEFAULT_PLAN.waves, sub: `${DEFAULT_PLAN.idleLast} idle slots in the last wave` },
    { id: "rule", label: "Rule of thumb", value: "2 to 3 tasks per core", sub: `${SLOTS * 2} to ${SLOTS * 3} partitions here` },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => usePartitions.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Floor",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: T.open },
      { id: "recap", label: "Recap", at: T.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pallet", "work-order-tag", "worker-bot", "sorting-hub", "partition-room"]), context: [] },
  realNames: REAL_NAMES[8],
};
