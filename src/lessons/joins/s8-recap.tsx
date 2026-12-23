"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { Footprint } from "@/sim/iso";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BAY_H, bay, GAUGE_AT, PAD_SCALE, Pallet, ReferenceSheets, slotTop, SortingHub, StageGauge, ZONES } from "../spark-floor";
import { AQE_THRESHOLD, THRESHOLD, TIMEOUT_S, SIZE_CAP, fmtSize } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HashBoard, MergeZipper } from "./parts";
import { useJoins } from "./store";
import { bayCenter, beltX, HUB_AT, ORDERS_R, PAD, PRODUCTS_AT, ST } from "./world";

/* Step 8 · Recap — size picks the strategy; AQE can switch it at runtime: drop each idea on the part of the floor it names. */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "small", label: "The small side: its size decides", objectId: "pallet", keepLabel: true, accepts: ["products"], hint: "The size of the smaller table, the products line, is what Spark compares with the 10 MB threshold." },
  { id: "broadcast", label: "Broadcast hash join", objectId: "reference-sheet", keepLabel: true, accepts: ["sheet-0", "sheet-1"], hint: "A broadcast hash join copies the small table to every workstation: that is the reference sheet on a bench." },
  { id: "merge", label: "Sort-merge join", objectId: "merge-point", keepLabel: true, accepts: ["zipper"], hint: "Sort-merge sorts both sides and zips them together: that is the merge zipper." },
  { id: "hash", label: "Shuffle hash join", objectId: "records-board", keepLabel: true, accepts: ["hash"], hint: "Shuffle hash builds a hash table from the smaller side of each partition: that is the hash board." },
  { id: "shuffle", label: "The shuffle both pay for", objectId: "sorting-hub", keepLabel: true, accepts: ["hub"], hint: "Sort-merge and shuffle hash both send both sides through the sorting hub." },
  { id: "aqe", label: "AQE: switch at run time", objectId: "stage-gauge", keepLabel: true, accepts: ["gauge"], hint: "AQE reads the real sizes at the stage boundary and can switch the strategy: that is the stage gauge." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { small: "products", broadcast: "sheet-0", merge: "zipper", hash: "hash", shuffle: "hub", aqe: "gauge" };

const top = (f: Footprint, h: number): Footprint => ({ ...f, h });
const around = (c: number, r: number, d: number, h: number): Footprint => ({ c0: c - d, c1: c + d, r0: r - d, r1: r + d, h });
const TARGETS: DropTarget[] = [
  { id: "products", label: "The products line", shape: { kind: "rect", rect: silhouette(ST, around(PRODUCTS_AT[0], PRODUCTS_AT[1], 0.45, 0.5)) } },
  { id: "sheet-0", label: "A reference sheet on workstation 1", shape: { kind: "rect", rect: silhouette(ST, top(bay(0), BAY_H + 0.15)) } },
  { id: "sheet-1", label: "A reference sheet on workstation 2", shape: { kind: "rect", rect: silhouette(ST, top(bay(1), BAY_H + 0.15)) } },
  { id: "zipper", label: "The merge zipper", shape: { kind: "rect", rect: silhouette(ST, top(bay(2), BAY_H + 0.15)) } },
  { id: "hash", label: "The hash board", shape: { kind: "rect", rect: silhouette(ST, top(bay(3), BAY_H + 0.15)) } },
  { id: "hub", label: "The sorting hub", shape: { kind: "rect", rect: silhouette(ST, ZONES.hub) } },
  { id: "gauge", label: "The stage gauge", shape: { kind: "rect", rect: silhouette(ST, around(GAUGE_AT[0], GAUGE_AT[1], 0.45, 0.9)) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const bay0 = bayCenter(0);
  const bay2 = bayCenter(2);
  const bay3 = bayCenter(3);
  const ring = "var(--success-text)";
  switch (id) {
    case "small":
      return { id, at: [PRODUCTS_AT[0], PRODUCTS_AT[1], 0.5], dx: 20, dy: -30, ring, factory: ["SMALL SIDE", "SIZE DECIDES"], technical: ["products", `≤ ${fmtSize(THRESHOLD)}: broadcast`] };
    case "broadcast":
      return { id, at: [bay0[0], bay0[1], BAY_H + 0.2], dx: -175, dy: 35, ring, factory: ["BROADCAST HASH JOIN"], technical: ["BroadcastHashJoin", "small side copied"] };
    case "merge":
      return { id, at: [bay2[0], bay2[1], BAY_H + 0.3], dx: 60, dy: 30, ring, factory: ["SORT-MERGE JOIN"], technical: ["SortMergeJoin", "both sides sorted"] };
    case "hash":
      return { id, at: [bay3[0], bay3[1], BAY_H + 0.3], dx: -10, dy: 50, ring, factory: ["SHUFFLE HASH JOIN"], technical: ["ShuffledHashJoin", "smaller side hashed"] };
    case "shuffle":
      return { id, at: HUB_AT, dx: 60, dy: 60, ring, factory: ["THE SHUFFLE"], technical: ["Exchange", "both sides by key"] };
    default:
      return { id, at: [GAUGE_AT[0], GAUGE_AT[1], 0.8], dx: -230, dy: -8, ring, factory: ["AQE READS THE REAL SIZES"], technical: ["AQE · adaptive threshold", fmtSize(AQE_THRESHOLD)] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useJoins.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useJoins((s) => s.placed);
  const picked = useJoins((s) => s.picked);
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
        <SortingHub />
        <ReferenceSheets executors={2} />
        {[0, 1].flatMap((b) => [0, 2].map((pad) => ({ b, pad }))).map(({ b, pad }) => {
          const [c, r, h] = slotTop(b, pad);
          return <Pallet key={`${b}${pad}`} c={c} r={r} h={h} size="large" scale={PAD_SCALE} state="running" />;
        })}
        {[2, 3].map((q) => {
          const [bc, br] = bayCenter(q);
          const [oc, orr, oh] = slotTop(q, PAD.orders);
          const [pc, pr, ph] = slotTop(q, PAD.products);
          return (
            <g key={q}>
              <Pallet c={oc} r={orr} h={oh} size="large" scale={PAD_SCALE} state="running" tab={q} />
              <Pallet c={pc} r={pr} h={ph} size="small" scale={PAD_SCALE} tab={q} />
              {q === 2 ? <MergeZipper c={bc} r={br} zipping /> : <HashBoard c={bc} r={br} probing />}
            </g>
          );
        })}
        <StageGauge c={GAUGE_AT[0]} r={GAUGE_AT[1]} state="read" sizes={[8, 30, 12, 20]} />
        <Pallet c={PRODUCTS_AT[0]} r={PRODUCTS_AT[1]} size="small" scale={0.7} />
        {Array.from({ length: 8 }, (_, i) => (
          <Pallet key={`o${i}`} c={beltX(i)} r={ORDERS_R} size="large" scale={0.6} />
        ))}
        <CheckRing f={ZONES.bays} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useJoins.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useJoins((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () =>
    CHIPS.filter((c) => !useJoins.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useJoins((s) => s.placed);
  const picked = useJoins((s) => s.picked);
  const hint = useJoins((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "plan", label: "Broadcast threshold at plan time", value: fmtSize(THRESHOLD), sub: "spark.sql.autoBroadcastJoinThreshold" },
    { id: "aqe", label: "Threshold when AQE re-plans", value: fmtSize(AQE_THRESHOLD), sub: "Databricks: spark.databricks.adaptive.autoBroadcastJoinThreshold" },
    { id: "limits", label: "Broadcast limits", value: `${TIMEOUT_S} s · ${fmtSize(SIZE_CAP)}`, sub: "timeout · size limit" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useJoins.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["reference-sheet", "merge-zipper", "hash-board", "sorting-hub", "stage-gauge", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
