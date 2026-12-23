"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { bay, hubIn, ReferenceSheets, SpillPuddle } from "../spark-floor";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { EXECUTORS, M, N } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { RestingShuffle } from "./resting";
import { useShuffle } from "./store";
import { BIN_R, binAt, HUB, reducerAt, ST } from "./world";

/* Step 9 · Recap — count the Exchanges: drop each term onto the object it names. */

const T = { recap: 1200, end: 2000 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "exchange", label: "Exchange", objectId: "sorting-hub", keepLabel: true, accepts: ["hub"], hint: "An Exchange is the sorting hub: the one building every shuffle goes through." },
  { id: "block", label: "Shuffle block", objectId: "shuffle-bin", keepLabel: true, accepts: ["bins"], hint: "A shuffle block is a bin: what one map task has for one reducer." },
  { id: "partition", label: "Shuffle partition", objectId: "pallet", keepLabel: true, accepts: ["r0", "r1", "r2"], hint: "A shuffle partition is one of the pallets east of the hub: everything one reduce task receives." },
  { id: "spill", label: "Spill to disk", objectId: "spill-puddle", keepLabel: true, accepts: ["spill"], hint: "A spill is the puddle: records that did not fit in memory and went to local disk." },
  { id: "broadcast", label: "Broadcast copy", objectId: "reference-sheet", keepLabel: true, accepts: ["s0", "s1", "s2", "s3"], hint: "A broadcast copy is a reference sheet: the small table handed to every workstation." },
];

const PUDDLE: [number, number] = [reducerAt(1)[0] + 1.0, reducerAt(1)[1] + 0.1];
const sheetAt = (i: number): [number, number] => [(bay(i).c0 + bay(i).c1) / 2, (bay(i).r0 + bay(i).r1) / 2];
const around = (c: number, r: number, d: number, h: number) => ({ c0: c - d, c1: c + d, r0: r - d, r1: r + d, h });

const TARGETS: DropTarget[] = [
  ...Array.from({ length: EXECUTORS }, (_, i) => ({ id: `s${i}`, label: `The reference sheet in bay ${i + 1}`, shape: { kind: "rect", rect: silhouette(ST.hub, around(...sheetAt(i), 0.25, 0.9)) } as const })),
  { id: "hub", label: "The sorting hub", shape: { kind: "rect", rect: silhouette(ST.hub, HUB) } },
  { id: "bins", label: "The shuffle bins", shape: { kind: "rect", rect: silhouette(ST.hub, { c0: hubIn(0)[0] - 0.5, c1: hubIn(M - 1)[0] + 0.5, r0: BIN_R - 0.2, r1: BIN_R + 0.2, h: 0.35 }) } },
  ...Array.from({ length: N }, (_, n) => ({ id: `r${n}`, label: `Reducer pallet ${n}`, shape: { kind: "rect", rect: silhouette(ST.hub, around(...reducerAt(n), 0.45, 0.7)) } as const })),
  { id: "spill", label: "The spill puddle", shape: { kind: "rect", rect: silhouette(ST.hub, around(...PUDDLE, 0.35, 0.2)) } },
];

const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
const [bc, br] = binAt(1, 1);
const [rc, rr] = reducerAt(1);
const [s3c, s3r] = sheetAt(3);
const NAMED: Record<string, PlateItem> = {
  exchange: { id: "exchange", at: hubTop, dx: -50, dy: -34, ring: "var(--success-text)", factory: ["EXCHANGE"], technical: ["Exchange", "the shuffle"] },
  block: { id: "block", at: [bc, br, 0.35], dx: -90, dy: 50, ring: "var(--success-text)", factory: ["SHUFFLE BLOCK"], technical: ["shuffle block", "one map task → one reducer"] },
  partition: { id: "partition", at: [rc, rr, 0.7], dx: 40, dy: -30, ring: "var(--success-text)", factory: ["SHUFFLE PARTITION"], technical: ["partition 0 to N−1", "one reduce task"] },
  spill: { id: "spill", at: [PUDDLE[0], PUDDLE[1], 0.2], dx: 50, dy: 46, ring: "var(--success-text)", factory: ["SPILL"], technical: ["Spill (disk)", "memory was short"] },
  broadcast: { id: "broadcast", at: [s3c, s3r, 0.9], dx: -20, dy: 52, ring: "var(--success-text)", factory: ["BROADCAST COPY"], technical: ["broadcast join", "one copy per executor"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useShuffle.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: s.set, release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useShuffle((s) => s.placed);
  const picked = useShuffle((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <RestingShuffle />
        <SpillPuddle c={PUDDLE[0]} r={PUDDLE[1]} size="small" />
        <ReferenceSheets executors={EXECUTORS} />
        <CheckRing f={HUB} show={done} pad={0.4} />
      </World>
      <AnchoredPlates station={ST.hub} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useShuffle.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useShuffle((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useShuffle.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, c.accepts[0]), 500 + i * 600));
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
  const placed = useShuffle((s) => s.placed);
  const picked = useShuffle((s) => s.picked);
  const hint = useShuffle((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "group", label: "Exchanges: group by", value: 1, sub: "the plan in step 5" },
    { id: "join", label: "Exchanges: join + group by", value: 2, sub: "1 with a broadcast (step 8)" },
    { id: "blocks", label: "Blocks in the toy run", value: M * N, unit: "blocks", sub: `${M} map × ${N} reduce` },
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={
        <RecapCheckCard
          instruction={recapOf(PANELS[9])}
          chips={CHIPS}
          placed={placed}
          pickedUp={picked}
          onPickUp={(id) => useShuffle.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: ST.hub,
  zone: "Sorting hub",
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
  legend: { focal: legendFromDictionary(["sorting-hub", "shuffle-bin", "pallet", "spill-puddle", "reference-sheet"]), context: [] },
  realNames: REAL_NAMES[9],
};
