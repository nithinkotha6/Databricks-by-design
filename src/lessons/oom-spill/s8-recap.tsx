"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import type { Footprint } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BENCH_F, BENCH_TOP, DESK_F, DriverDesk, SPILL_AT, WorkbenchMemory, benchAt, padAt } from "../repair-bay";
import { GB } from "../repair-bay";
import { Pads } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { ST_BENCH } from "./world";

/* Step 8 · Recap — spill is slow and OOM is fatal; both trace back to layout or skew: drop each idea on the part of the bench it describes (the bench rests overflowing, with a hot pallet and a buried desk). */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "spill", label: "Spill is slow, not fatal: the overflow goes to disk", objectId: "spill-puddle", keepLabel: true, accepts: ["floor"], hint: "Spilled data lands on the floor: the spill puddle, which is local disk." },
  { id: "oom", label: "Executor OOM: one item bigger than its share cannot spill", objectId: "workbench", keepLabel: true, accepts: ["exec"], hint: "Working data sits in the execution side of the bench: an item that cannot spill has to fit there." },
  { id: "evict", label: "Execution pushes cache out, but only down to a protected size", objectId: "crate", keepLabel: true, accepts: ["storage"], hint: "Cached data sits in crates on the storage side of the bench." },
  { id: "driver", label: "Driver OOM: collect(), toPandas() or a big broadcast lands here", objectId: "control-booth", keepLabel: true, accepts: ["desk"], hint: "Everything collected on the driver piles up on the foreman's desk." },
  { id: "parts", label: "More partitions: each task needs less memory", objectId: "pallet", keepLabel: true, accepts: ["pads"], hint: "Each pallet on the pads is one partition: more of them means smaller ones." },
  { id: "skew", label: "One hot key makes one task too big", objectId: "pallet", keepLabel: true, accepts: ["hot"], hint: "The towering, caution-striped pallet is the skewed partition." },
];
const SHOW_ME: Record<string, string> = { spill: "floor", oom: "exec", evict: "storage", driver: "desk", parts: "pads", skew: "hot" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const TARGETS: DropTarget[] = [
  { id: "floor", label: "The spill floor", shape: { kind: "rect", rect: silhouette(ST_BENCH, around(SPILL_AT[0], SPILL_AT[1], 2.2, 1.1, 0.3)) } },
  { id: "exec", label: "The execution side of the bench", shape: { kind: "rect", rect: silhouette(ST_BENCH, { ...BENCH_F, c1: benchAt(0.5), h: BENCH_TOP + 0.5 }) } },
  { id: "storage", label: "The storage side of the bench", shape: { kind: "rect", rect: silhouette(ST_BENCH, { ...BENCH_F, c0: benchAt(0.5), h: BENCH_TOP + 0.5 }) } },
  { id: "desk", label: "The foreman's desk", shape: { kind: "rect", rect: silhouette(ST_BENCH, { ...DESK_F, h: DESK_F.h + 0.8 }) } },
  { id: "pads", label: "The task pallets", shape: { kind: "rect", rect: silhouette(ST_BENCH, { c0: padAt(1)[0] - 0.6, c1: padAt(7)[0] + 0.6, r0: padAt(1)[1] - 0.6, r1: padAt(1)[1] + 0.6, h: 0.6 }) } },
  { id: "hot", label: "The hot pallet", shape: { kind: "rect", rect: silhouette(ST_BENCH, around(padAt(0)[0], padAt(0)[1], 0.8, 0.8, 1.3)) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "spill":
      return { id, at: [SPILL_AT[0], SPILL_AT[1], 0.2], dx: 46, dy: 34, ring, factory: ["SPILL: SLOW, NOT FATAL"], technical: ["Spill (Disk)"] };
    case "oom":
      return { id, at: [benchAt(0.25), BENCH_F.r0, BENCH_TOP + 2.2], dx: -70, dy: -24, ring, factory: ["OOM: NOTHING TO SPILL"], technical: ["OutOfMemoryError"] };
    case "evict":
      return { id, at: [benchAt(0.85), BENCH_F.r0, BENCH_TOP + 2.2], dx: 10, dy: -24, ring, factory: ["PUSHED OUT TO A MINIMUM"], technical: ["storageFraction"] };
    case "driver":
      return { id, at: [DESK_F.c0 + 3.5, DESK_F.r0, DESK_F.h + 2.2], dx: -20, dy: -40, ring, factory: ["DRIVER OOM"], technical: ["maxResultSize · heap"] };
    case "parts":
      return { id, at: [padAt(4)[0], padAt(4)[1], 0.6], dx: -50, dy: 66, ring, factory: ["MORE, SMALLER PARTITIONS"], technical: ["shuffle.partitions"] };
    default:
      return { id, at: [padAt(0)[0], padAt(0)[1], 2.4], dx: -30, dy: 74, ring, factory: ["ONE HOT KEY"], technical: ["skew"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useOom.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: 1, c1: 30, r0: 34, r1: 47, h: 0 };

function Scene() {
  const placed = useOom((s) => s.placed);
  const picked = useOom((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <WorkbenchMemory demand={{ execution: 6 * GB, storage: 2 * GB }} />
        <DriverDesk papers={20} />
        <Pads items={Array.from({ length: 8 }, (_, k) => (k === 0 ? { k, size: "huge" as const, skewed: true, state: "running" as const } : { k, size: "small" as const, state: "running" as const }))} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST_BENCH} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useOom.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useOom((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useOom.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useOom((s) => s.placed);
  const picked = useOom((s) => s.picked);
  const hint = useOom((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "spill", label: "Spill", value: "Slow, not fatal", sub: "Spill (Memory) and Spill (Disk) in the Spark UI" },
    { id: "oom", label: "OOM", value: "Fatal", sub: "the task, the executor or the job fails" },
    { id: "cause", label: "Usual cause", value: "Layout or skew", sub: "fix that first, bigger nodes last" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useOom.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST_BENCH,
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
  legend: { focal: legendFromDictionary(["workbench", "spill-puddle", "control-booth", "pallet"]), context: [] },
  realNames: REAL_NAMES[8],
};
