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
import { frameAt, HIST_AT, Pallet, pieceAt, SaltSplitter, SIDE_TRAY_AT, SkewDock, SMALL_AT, SPLITTER_AT, StageBar, TaskHistogram, TOWER_AT } from "../tuning-shop";
import { durationsOf, fmtMs, runOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkew } from "./store";
import { ST } from "./world";

/* Step 9 · Recap — diagnose with the max ÷ median ratio, then pick the cheapest fix: drop each idea on the part of the dock it names (the dock rests with the hot tower and every fix's machine in place). */

const T = { recap: 800, end: 1500 } as const;
const RUN = runOf({ kind: "null", share: 0.4, fix: null });
const D = durationsOf(RUN);

const CHIPS: RecapChipRule[] = [
  { id: "ratio", label: "Max ÷ median tells you it is skew", objectId: "control-screen", keepLabel: true, accepts: ["hist"], hint: "The diagnosis is read off the task durations: the histogram of the Spark UI." },
  { id: "tower", label: "One hot key becomes one huge partition", objectId: "pallet", keepLabel: true, accepts: ["tower"], hint: "All rows of one key hash to the same partition: the tower." },
  { id: "aqe", label: "AQE skew join splits the big partition (joins)", objectId: "pallet", keepLabel: true, accepts: ["slices"], hint: "AQE cuts the hot partition into slices at run time: the pallets east of the tower." },
  { id: "salt", label: "Salting spreads a key over N sub-keys", objectId: "salt-splitter", keepLabel: true, accepts: ["splitter"], hint: "The salt splitter fans one key out over N lanes." },
  { id: "broadcast", label: "Broadcast the small side: no shuffle of the big one", objectId: "table-bay", keepLabel: true, accepts: ["small"], hint: "The small side is the table that is copied to every executor." },
  { id: "null", label: "Split NULL and placeholder keys off first", objectId: "result-tray", keepLabel: true, accepts: ["side"], hint: "Rows split off before the shuffle wait on their own path: the side tray." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { ratio: "hist", tower: "tower", aqe: "slices", salt: "splitter", broadcast: "small", null: "side" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const [hx, hy] = frameAt(ST, HIST_AT[0], HIST_AT[1], HIST_AT[2]);
const TARGETS: DropTarget[] = [
  { id: "hist", label: "The task-duration histogram", shape: { kind: "rect", rect: [hx - 120, hy - 124, hx + 120, hy + 6] } },
  { id: "tower", label: "The hot pallet", shape: { kind: "rect", rect: silhouette(ST, around(TOWER_AT[0], TOWER_AT[1], 0.9, 0.9, 2)) } },
  { id: "slices", label: "Where AQE's slices land", shape: { kind: "rect", rect: silhouette(ST, around(pieceAt(1, 4)[0], TOWER_AT[1], 0.7, 3.4, 0.6)) } },
  { id: "splitter", label: "The salt splitter", shape: { kind: "rect", rect: silhouette(ST, around(SPLITTER_AT[0], SPLITTER_AT[1], 0.8, 0.8, 1)) } },
  { id: "small", label: "The small side", shape: { kind: "rect", rect: silhouette(ST, around(SMALL_AT[0], SMALL_AT[1], 0.8, 0.6, 0.4)) } },
  { id: "side", label: "The side tray", shape: { kind: "rect", rect: silhouette(ST, around(SIDE_TRAY_AT[0], SIDE_TRAY_AT[1], 0.9, 0.7, 0.3)) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "ratio":
      return { id, at: [HIST_AT[0], HIST_AT[1], 8.4], dx: -90, dy: -6, ring, factory: ["MAX ÷ MEDIAN FIRST"], technical: ["Summary Metrics"] };
    case "tower":
      return { id, at: [TOWER_AT[0], TOWER_AT[1], 2.2], dx: -60, dy: -26, ring, factory: ["ONE KEY, ONE PARTITION"], technical: ["hashpartitioning"] };
    case "aqe":
      return { id, at: [pieceAt(1, 4)[0], TOWER_AT[1] + 2, 0.4], dx: 10, dy: 75, ring, factory: ["AQE SKEW JOIN"], technical: ["skewJoin.enabled"] };
    case "salt":
      return { id, at: [SPLITTER_AT[0], SPLITTER_AT[1], 0.4], dx: -30, dy: 70, ring, factory: ["SALTING"], technical: ["salt column"] };
    case "broadcast":
      return { id, at: [SMALL_AT[0], SMALL_AT[1], 0.4], dx: -140, dy: 60, ring, factory: ["BROADCAST THE SMALL SIDE"], technical: ["broadcast()"] };
    default:
      return { id, at: [SIDE_TRAY_AT[0], SIDE_TRAY_AT[1], 0.4], dx: -190, dy: 36, ring, factory: ["SPLIT NULL KEYS OFF"], technical: ["IS NOT NULL"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useSkew.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: 1, c1: 38, r0: 38, r1: 52, h: 0 };

function Scene() {
  const placed = useSkew((s) => s.placed);
  const picked = useSkew((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <SkewDock sizes={RUN.sizes} hot={RUN.hot} finished={RUN.sizes.length - 1} bar={false} />
        <StageBar done={RUN.total - 1} total={RUN.total} running={1} label="Stage 3" />
        <SaltSplitter c={SPLITTER_AT[0]} r={SPLITTER_AT[1]} state="off" n={4} />
        {[0, 1, 2, 3].map((k) => {
          const [c, r] = pieceAt(k, 4);
          return <Pallet key={k} c={c} r={r} size="medium" scale={0.55} state="ghost" hover={false} />;
        })}
        <TaskHistogram c={HIST_AT[0]} r={HIST_AT[1]} h={HIST_AT[2]} bins={RUN.bins} title="Task duration (modelled)" fmt={fmtMs} stats={{ median: fmtMs(D.median), max: fmtMs(D.max), ratio: `${D.ratio.toFixed(1)}×` }} />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useSkew.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useSkew((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useSkew.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useSkew((s) => s.placed);
  const picked = useSkew((s) => s.picked);
  const hint = useSkew((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "diag", label: "Diagnose with", value: "Max ÷ median", sub: "of task time and rows, in the Spark UI" },
    { id: "healthy", label: "A healthy stage", value: "≈ 1×", sub: "10× or more, or spill on one task: skew" },
    { id: "fix", label: "Cheapest first", value: "Filter · AQE · broadcast", sub: "salting last" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useSkew.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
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
  legend: { focal: legendFromDictionary(["pallet", "salt-splitter", "control-screen", "result-tray"]), context: [] },
  realNames: REAL_NAMES[9],
};
