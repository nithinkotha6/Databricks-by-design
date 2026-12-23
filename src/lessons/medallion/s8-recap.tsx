"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { placeChip, type RecapChipRule } from "../recap";
import { MedPanel } from "./panel";
import { PANELS, REAL_NAMES } from "./panels";
import { useMedallion } from "./store";
import { floorCenter, FLOOR_IDS, FLOORS, STATIONS, type FloorId } from "./world";

/* Step 8 · Recap: each floor's contract, who reads it and what it guarantees. */

const ST = STATIONS.overview;
const T = { open: 0, recap: 1200, end: 2000 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "asis", label: "Exactly as delivered", objectId: "crate", accepts: ["bronze"], keepLabel: true, hint: "Exactly as delivered is bronze: raw files with nothing changed." },
  { id: "audit", label: "Auditors and replay", objectId: "reader-bot", accepts: ["bronze"], keepLabel: true, hint: "Auditors and a replay both need the unchanged originals, and only bronze keeps them." },
  { id: "clean", label: "Typed, deduplicated rows", objectId: "table-bay", accepts: ["silver"], keepLabel: true, hint: "Typed, deduplicated rows are what the silver line produces." },
  { id: "sci", label: "Data scientists", objectId: "reader-bot", accepts: ["silver"], keepLabel: true, hint: "Data scientists usually start from silver: clean rows with the detail still in them." },
  { id: "shape", label: "Business-shaped tables", objectId: "table-bay", accepts: ["gold"], keepLabel: true, hint: "Business-shaped aggregates and star schemas are gold." },
  { id: "cfo", label: "The CFO's dashboard", objectId: "report-screen", accepts: ["gold"], keepLabel: true, hint: "The CFO's dashboard reads gold, through the views." },
];
const SHOW_ME: Record<string, FloorId> = { asis: "bronze", audit: "bronze", clean: "silver", sci: "silver", shape: "gold", cfo: "gold" };

/** What a correct drop leaves on its floor: [Factory lines, Technical lines], and the floor. */
const NAMED: Record<string, { floor: FloorId; factory: string[]; technical: string[] }> = {
  asis: { floor: "bronze", factory: ["AS DELIVERED"], technical: ["bronze table", "append-only"] },
  audit: { floor: "bronze", factory: ["AUDIT + REPLAY"], technical: ["audit trail", "replay source"] },
  clean: { floor: "silver", factory: ["CLEAN ROWS"], technical: ["silver table", "typed, deduplicated"] },
  sci: { floor: "silver", factory: ["DATA SCIENTISTS"], technical: ["model training", "clean detailed rows"] },
  shape: { floor: "gold", factory: ["BUSINESS TABLES"], technical: ["gold table", "aggregates, star"] },
  cfo: { floor: "gold", factory: ["CFO DASHBOARD"], technical: ["BI dashboard", "reads the views"] },
};

const floorPoly = (id: FloorId): Point[] => {
  const f = FLOORS[id];
  return [project(ST, f.c0, f.r0), project(ST, f.c1, f.r0), project(ST, f.c1, f.r1), project(ST, f.c0, f.r1)];
};
const TARGETS: DropTarget[] = FLOOR_IDS.map((id) => ({ id, label: `The ${id} floor`, shape: { kind: "poly", points: floorPoly(id) } }));

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useMedallion.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useMedallion((s) => s.placed);
  const picked = useMedallion((s) => s.picked);
  const place = usePlace();
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const counts: Record<string, number> = {};
  const items: PlateItem[] = placed.map((id) => {
    const n = NAMED[id];
    const k = counts[n.floor] ?? 0;
    counts[n.floor] = k + 1;
    const [c] = floorCenter(n.floor);
    return { id, at: [c, 2, 0] as const, dx: -60, dy: -34 - k * 40, ring: "var(--success-text)", factory: n.factory, technical: n.technical };
  });
  return (
    <>
      <World>
        <CheckRing f={{ c0: 3, c1: 28, r0: 2, r1: 9, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useMedallion.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useMedallion((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useMedallion.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useMedallion((s) => s.placed);
  const picked = useMedallion((s) => s.picked);
  const hint = useMedallion((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "floors", label: "Floors", value: 3, sub: "bronze · silver · gold" },
    { id: "replay", label: "Replay source", value: "Bronze", sub: "only ever appended to" },
    { id: "fix", label: "A mistake is fixed by", value: "Replaying", sub: "never by editing in place" },
  ];
  return (
    <MedPanel
      n={8}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useMedallion.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: ST,
  zone: "Medallion",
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
  legend: { focal: legendFromDictionary(["table-bay", "crate", "reader-bot", "report-screen", "check-ring"]), context: [] },
  realNames: REAL_NAMES[8],
};
