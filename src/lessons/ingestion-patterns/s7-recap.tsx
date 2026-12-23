"use client";

import { useEffect } from "react";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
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
import { BRONZE_BAY, DOORBELL_AT, DOORS, STATIONS, SUPPLIER, TARGET, ZONES } from "../receiving-docks";
import { PANELS, REAL_NAMES } from "./panels";
import { useIngest } from "./store";

/* Step 7 · Recap: drop each idea on the part of the campus it describes. */

const ST = STATIONS.campus;
const T = { recap: 800, end: 1500 } as const;

const CHIPS: RecapChipRule[] = [
  { id: "landing", label: "A landing zone is a folder of files", objectId: "landing-lot", keepLabel: true, accepts: ["yard"], hint: "The landing zone is the yard where source systems drop files." },
  { id: "reload", label: "Reload everything: cost grows with history", objectId: "receiving-dock", keepLabel: true, accepts: ["d0"], hint: "Reload everything is the first door: it re-reads the whole yard each run." },
  { id: "copy", label: "COPY INTO skips files it already loaded", objectId: "checkoff-list", keepLabel: true, accepts: ["d1"], hint: "COPY INTO checks off the files it loaded: the second door." },
  { id: "auto", label: "Auto Loader takes new files in as they land", objectId: "receiving-dock", keepLabel: true, accepts: ["d2"], hint: "Auto Loader is the third door: a streaming source for files." },
  { id: "connect", label: "A managed connector reads the database", objectId: "supplier-truck", keepLabel: true, accepts: ["supplier", "d3"], hint: "A managed connector is the supplier truck: it reads the database, not files." },
  { id: "bronze", label: "Each record lands once in bronze", objectId: "crate", keepLabel: true, accepts: ["bronze"], hint: "Records end in the bronze table at the end of the belt." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { landing: "yard", reload: "d0", copy: "d1", auto: "d2", connect: "supplier", bronze: "bronze" };

const door = (k: number) => ({ c0: 33, c1: 41, r0: DOORS[k].gap[0], r1: DOORS[k].gap[1], h: 2.2 });
const yardPoly = [[ZONES.yard.c0, ZONES.yard.r0], [ZONES.yard.c1, ZONES.yard.r0], [ZONES.yard.c1, ZONES.yard.r1], [ZONES.yard.c0, ZONES.yard.r1]].map(([c, r]) => project(ST, c, r, 0));
const TARGETS: DropTarget[] = [
  { id: "yard", label: "The landing zone", shape: { kind: "poly", points: yardPoly }, quiet: true },
  ...[0, 1, 2, 3].map((k): DropTarget => ({ id: `d${k}`, label: `Dock door ${k + 1}`, shape: { kind: "rect", rect: silhouette(ST, door(k), 4) } })),
  { id: "supplier", label: "The SQL Server supplier", shape: { kind: "rect", rect: silhouette(ST, SUPPLIER) } },
  { id: "bronze", label: `The bronze table ${TARGET.table}`, shape: { kind: "rect", rect: silhouette(ST, BRONZE_BAY) } },
];

/** The plate a correct drop leaves on its object. */
function named(id: string): PlateItem {
  const ring = "var(--success-text)";
  const lift = (k: number): [number, number, number] => {
    const d = DOORBELL_AT(k);
    return [d[0], d[1], d[2]];
  };
  switch (id) {
    case "landing":
      return { id, at: [15, 12, 0], dx: -60, dy: 50, ring, factory: ["LANDING ZONE", "SOURCE FILES WAIT HERE"], technical: ["Folder or volume in ADLS", "files the source wrote"] };
    case "reload":
      return { id, at: lift(0), dx: 12, dy: -122, ring, factory: ["RELOAD EVERYTHING", "COST GROWS WITH HISTORY"], technical: ["Full reload", "re-reads every file"] };
    case "copy":
      return { id, at: lift(1), dx: 12, dy: -92, ring, factory: ["COPY INTO", "SKIPS LOADED FILES"], technical: ["COPY INTO", "idempotent file load"] };
    case "auto":
      return { id, at: lift(2), dx: 12, dy: -62, ring, factory: ["AUTO LOADER", "NEW FILES AS THEY LAND"], technical: ["Auto Loader (cloudFiles)", "streaming source for files"] };
    case "connect":
      return { id, at: [(SUPPLIER.c0 + SUPPLIER.c1) / 2, (SUPPLIER.r0 + SUPPLIER.r1) / 2, SUPPLIER.h], dx: -40, dy: 70, ring, factory: ["MANAGED CONNECTOR", "READS THE DATABASE"], technical: ["Lakeflow Connect", "databases and SaaS apps"] };
    default:
      return { id, at: [(BRONZE_BAY.c0 + BRONZE_BAY.c1) / 2, BRONZE_BAY.r1, BRONZE_BAY.h], dx: -80, dy: 74, ring, factory: ["BRONZE TABLE", "EACH RECORD ONCE"], technical: [TARGET.table, "loaded once"] };
  }
}

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useIngest.getState();
    if (CHIPS.find((c) => c.id === chipId)?.accepts.includes(targetId)) s.set({ placedAt: { ...s.placedAt, [chipId]: targetId } });
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useIngest((s) => s.placed);
  const picked = useIngest((s) => s.picked);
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
        <CheckRing f={ZONES.lot} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useIngest.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useIngest((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useIngest.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useIngest((s) => s.placed);
  const picked = useIngest((s) => s.picked);
  const hint = useIngest((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "files", label: "Files, small and idempotent", value: "COPY INTO", sub: "or Auto Loader for more files" },
    { id: "many", label: "Many files, arriving all day", value: "Auto Loader", sub: "a streaming source: cloudFiles" },
    { id: "db", label: "A database or SaaS app", value: "Managed connector", sub: "Lakeflow Connect" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={7}
      facts={facts}
      times={[0, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[7])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useIngest.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step7: StepDef = {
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
  legend: { focal: legendFromDictionary(["landing-lot", "receiving-dock", "checkoff-list", "supplier-truck", "check-ring"]), context: [] },
  realNames: REAL_NAMES[7],
};
