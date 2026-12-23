"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, type DropShape, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { COUNTER_F, CounterWindow, QueueLane, SIZE_PLATE_AT, STATIONS, ServiceCounter, SizePlate, windowOf } from "../service-counter";
import { PANELS, REAL_NAMES } from "./panels";
import { useWa } from "./store";

/* Step 7 · Recap: size for complexity, clusters for concurrency. Drop each need on the size plate, the row of windows or the counter itself. */

const ST = STATIONS.front;
const T = { open: 0, recap: 1000, end: 1600 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "spill", label: "A heavy query spilling to disk", objectId: "size-plate", accepts: ["size"], keepLabel: true, hint: "One heavy query needs more clerks behind its window: a bigger size. The docs also say to increase the size when queries spill." },
  { id: "workers", label: "Workers per cluster: 1 to 256", objectId: "size-plate", accepts: ["size"], keepLabel: true, hint: "Workers per cluster is what the size sets: 2X-Small has 1 and 4X-Large has 256." },
  { id: "crowd", label: "50 dashboard users at once", objectId: "counter-window", accepts: ["windows"], keepLabel: true, hint: "Many people asking at the same moment is concurrency: more windows, which means more clusters." },
  { id: "max", label: "The maximum number of clusters", objectId: "counter-window", accepts: ["windows"], keepLabel: true, hint: "The cluster count is how many windows may be open: the row of counter windows." },
  { id: "idle", label: "Stops itself when nobody asks", objectId: "service-counter", accepts: ["counter"], keepLabel: true, hint: "Auto-stop belongs to the whole counter: after the idle minutes the shutters come down." },
  { id: "nodata", label: "Holds no data, reads Delta tables", objectId: "service-counter", accepts: ["counter"], keepLabel: true, hint: "The warehouse is compute only: the whole counter reads files from storage and keeps none." },
];
const SHOW_ME: Record<string, string> = { spill: "size", workers: "size", crowd: "windows", max: "windows", idle: "counter", nodata: "counter" };

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const ROW: Footprint = { c0: windowOf(0).c0, c1: windowOf(3).c1, r0: windowOf(0).r0, r1: windowOf(0).r1, h: 0 };
const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "size", label: "The size plate", shape: spot(SIZE_PLATE_AT[0], SIZE_PLATE_AT[1], SIZE_PLATE_AT[2], 30) },
  { id: "windows", label: "The counter windows", shape: { kind: "poly", points: top(ROW) } },
  { id: "counter", label: "The service counter", shape: { kind: "poly", points: top(COUNTER_F) } },
];

const NAMED: Record<string, PlateItem> = {
  spill: { id: "spill", at: [SIZE_PLATE_AT[0], SIZE_PLATE_AT[1], SIZE_PLATE_AT[2]], dx: 30, dy: -50, ring: "var(--success-text)", factory: ["BIGGER SIZE FIXES COMPLEXITY"], technical: ["increase the cluster size", "spilling, heavy queries"] },
  workers: { id: "workers", at: [SIZE_PLATE_AT[0], SIZE_PLATE_AT[1], SIZE_PLATE_AT[2]], dx: 30, dy: -100, ring: "var(--success-text)", factory: ["CLERKS PER WINDOW"], technical: ["workers per cluster", "1 (2X-Small) to 256 (4X-Large)"] },
  crowd: { id: "crowd", at: [(ROW.c0 + ROW.c1) / 2, ROW.r0 + 2, 2.4], dx: -60, dy: -60, ring: "var(--success-text)", factory: ["MORE WINDOWS FIX CONCURRENCY"], technical: ["add clusters", "about 1 per 10 concurrent queries"] },
  max: { id: "max", at: [(ROW.c0 + ROW.c1) / 2, ROW.r0 + 2, 2.4], dx: -60, dy: -110, ring: "var(--success-text)", factory: ["HOW MANY WINDOWS MAY OPEN"], technical: ["max clusters", "set per warehouse"] },
  idle: { id: "idle", at: [19, 4.4, 2.3], dx: -150, dy: -64, ring: "var(--success-text)", factory: ["SHUTTERS DOWN WHEN IDLE"], technical: ["Auto Stop", "ends the idle bill"] },
  nodata: { id: "nodata", at: [19, 4.4, 2.3], dx: -150, dy: -114, ring: "var(--success-text)", factory: ["NO DATA INSIDE"], technical: ["compute only", "tables stay in storage"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useWa.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useWa((s) => s.placed);
  const picked = useWa((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <ServiceCounter state="running" windows={3} />
        <QueueLane count={2} />
        {[0, 1, 2, 3].map((i) => (
          <CounterWindow key={i} i={i} state="open" workers={4} busy={2} />
        ))}
        <SizePlate size="Small" />        <CheckRing f={ROW} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useWa.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useWa((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useWa.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useWa((s) => s.placed);
  const picked = useWa((s) => s.picked);
  const hint = useWa((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "size", label: "Size answers", value: "Complexity", sub: "clerks per window" },
    { id: "clusters", label: "Cluster count answers", value: "Concurrency", sub: "windows open" },
    { id: "stop", label: "Auto-stop answers", value: "Idle cost", sub: "shutters down when quiet" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useWa.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
  station: ST,
  zone: "Counter",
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
  legend: { focal: legendFromDictionary(["service-counter", "counter-window", "size-plate", "photon-bot"]), context: [] },
  realNames: REAL_NAMES[7],
};
