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
import { LEFT, NoteCard, RIGHT } from "./cards";
import { Live } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, DIM_BAY, HOPPER_AT, MV_BAY, ORDERS, ST, ST_BAY } from "./world";

/* Step 8 · Recap — drop each idea on the part of the lot it describes (everything rests built; the case is fresh). */

const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "orders", label: "Both stations read the same orders", objectId: "table-bay", keepLabel: true, accepts: ["orders"], hint: "The shared input: the tall bay on the west side, where both belts start." },
  { id: "dim", label: "A corrected customer fixes old rows in a materialized view only", objectId: "table-bay", keepLabel: true, accepts: ["dim"], hint: "The customers table: the dimension that gets corrected. A streaming table does not recompute its join." },
  { id: "once", label: "A streaming table takes each input row once", objectId: "intake-hopper", keepLabel: true, accepts: ["hopper"], hint: "The intake hopper at the streaming table's west end." },
  { id: "ingest", label: "Streaming tables: ingestion and append flows", objectId: "table-bay", keepLabel: true, accepts: ["st"], hint: "The streaming-table station on the north lane." },
  { id: "transform", label: "Materialized views: transformations and aggregates", objectId: "display-case", keepLabel: true, accepts: ["mv"], hint: "The materialized view in its display case on the south lane." },
  { id: "badge", label: "Incremental when it can, full recompute when it must", objectId: "display-case", keepLabel: true, accepts: ["badge"], hint: "The refresh badge on the display case." },
];
const SHOW_ME: Record<string, string> = { orders: "orders", dim: "dim", once: "hopper", ingest: "st", transform: "mv", badge: "badge" };

const around = (c: number, r: number, dc: number, dr: number, h: number): Footprint => ({ c0: c - dc, c1: c + dc, r0: r - dr, r1: r + dr, h });
const TARGETS: DropTarget[] = [
  { id: "orders", label: "The orders table", shape: { kind: "rect", rect: silhouette(ST, { ...ORDERS, h: 0.9 }) } },
  { id: "dim", label: "The customers table", shape: { kind: "rect", rect: silhouette(ST, { ...DIM_BAY, h: 0.9 }) } },
  { id: "st", label: "The streaming-table station", shape: { kind: "rect", rect: silhouette(ST, { ...ST_BAY, h: 0.9 }) } },
  { id: "hopper", label: "The intake hopper", shape: { kind: "rect", rect: silhouette(ST, around(HOPPER_AT[0], HOPPER_AT[1], 0.6, 0.6, 1.2)) } },
  { id: "mv", label: "The materialized-view station", shape: { kind: "rect", rect: silhouette(ST, { ...MV_BAY, h: 1.5 }) } },
  { id: "badge", label: "The refresh badge", shape: { kind: "rect", rect: silhouette(ST, around(14, 17, 1.8, 0.9, 2.2), 2) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  switch (id) {
    case "orders":
      return { id, at: AT.orders, dx: -150, dy: 84, ring, factory: ["SHARED INPUT", "BOTH STATIONS READ IT"], technical: ["contoso.silver.orders", "read by both stations"] };
    case "dim":
      return { id, at: AT.dim, dx: 6, dy: -40, ring, factory: ["A CORRECTION REACHES", "EVERY ROW IN THE VIEW"], technical: ["Materialized view", "recomputes the join"] };
    case "once":
      return { id, at: AT.hopper, dx: -200, dy: -56, ring, factory: ["EACH ROW ONCE", "THE HOPPER TAKES IT"], technical: ["Streaming table", "each input row processed once"] };
    case "ingest":
      return { id, at: AT.stBay, dx: 40, dy: -52, ring, factory: ["INGESTION, APPEND FLOWS", "STREAMING TABLE"], technical: ["Streaming table", "ingestion and append flows"] };
    case "transform":
      return { id, at: AT.mvBay, dx: -230, dy: 62, ring, factory: ["TRANSFORMS, AGGREGATES", "MATERIALIZED VIEW"], technical: ["Materialized view", "transformations and aggregates"] };
    default:
      return { id, at: AT.badge, dx: 30, dy: 74, ring, factory: ["INCREMENTAL WHEN IT CAN", "FULL WHEN IT MUST"], technical: ["Refresh type", "incremental or full recompute"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useSt.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

const RING: Footprint = { c0: 1, c1: 26, r0: 5, r1: 21, h: 0 };

function Scene() {
  const placed = useSt((s) => s.placed);
  const picked = useSt((s) => s.picked);
  const place = usePlace();
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Live />
        <CheckRing f={RING} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={placed.map(named)} />
      <Screen>
        <NoteCard x={LEFT.x} w={LEFT.w} title="STREAMING TABLE" lines={["Takes each input row once.", "Ingestion and append flows.", "Past rows are never revised.", "Low latency, cost follows the new rows."]} />
        <NoteCard x={RIGHT.x} w={RIGHT.w} title="MATERIALIZED VIEW" lines={["Matches the inputs as they are now.", "Transformations, aggregates and joins.", "Incremental when it can, full recompute when it must.", "Correct as of the last refresh."]} />
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useSt.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useSt((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useSt.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useSt((s) => s.placed);
  const picked = useSt((s) => s.picked);
  const hint = useSt((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "st", label: "Streaming table", value: "Once", sub: "ingestion and append flows" },
    { id: "mv", label: "Materialized view", value: "Current", sub: "transformations and aggregates" },
    { id: "refresh", label: "A view refreshes", value: "Incremental or full", sub: "same result, different work" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useSt.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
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
  legend: { focal: legendFromDictionary(["intake-hopper", "table-bay", "display-case", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[8],
};
