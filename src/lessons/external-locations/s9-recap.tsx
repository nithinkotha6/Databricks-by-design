"use client";

import { useGate, usePassed, useSim } from "@/sim/context";
import { project, type Footprint, type Point } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { useSchedule } from "../ledger-room/hooks";
import { KEY_BOX_AT, KeyTag, LOCKERS, LOT_GATES, LOTS, STATIONS } from "../security-office";
import { ASKS, CONNECTOR, CREDENTIAL, LANDING, SHORT_PATH } from "./model";
import { LandingContents, LegacyCrates, ManagedCrates, TableSign } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useEx } from "./store";
import { inLot, KEY_TAG_AT, SIGN_AT } from "./world";

/* Step 9 · Recap — the chain from the key box to the lots: each term goes on the object it names. */

const ST = STATIONS.gateYard;
const T = { recap: 1200, end: 2000 } as const;
const SIGN_LANDING: [number, number] = [LOT_GATES.landing[0], LOT_GATES.landing[1] - 0.9];
const SIGN_LEGACY: [number, number] = [LOT_GATES.legacy[0], LOT_GATES.legacy[1] - 0.9];

const CHIPS: RecapChipRule[] = [
  { id: "connector", label: "Access connector", objectId: "key-box", keepLabel: true, accepts: ["keybox"], hint: "The access connector is the key box on the office wall: an Azure resource that holds the managed identity." },
  { id: "credential", label: "Storage credential", objectId: "key-tag", keepLabel: true, accepts: ["keytag"], hint: "The storage credential is the key tag: it wraps the access connector inside Unity Catalog." },
  { id: "location", label: "External location", objectId: "padlock-sign", keepLabel: true, accepts: ["sign-landing", "sign-legacy"], hint: "An external location is a padlock sign on a lot: one credential plus one path, with its own grants." },
  { id: "managed", label: "Managed table", objectId: "table-bay", keepLabel: true, accepts: ["managed-lot"], hint: "A managed table lives in the managed lot: Unity Catalog picks the path and runs the lifecycle." },
  { id: "external", label: "External table", objectId: "storage-yard", keepLabel: true, accepts: ["legacy-lot"], hint: "An external table points at a folder you own: its files sit in an external lot." },
  { id: "volume", label: "Volume", objectId: "volume-locker", keepLabel: true, accepts: ["lockers"], hint: "A volume is a governed folder for files that are not a table: the lockers." },
];

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const around = (c: number, r: number, w: number, h: number): Footprint => ({ c0: c - w, c1: c + w, r0: r - w, r1: r + w, h });
const lockerBox: Footprint = { c0: LOCKERS[0][0] - 0.5, c1: LOCKERS[2][0] + 0.5, r0: LOCKERS[0][1] - 0.3, r1: LOCKERS[0][1] + 0.3, h: 1.5 };

// Later targets sit on top: the padlock signs and the lockers come after the lots they stand in.
const TARGETS: DropTarget[] = [
  { id: "managed-lot", label: "The managed lot", shape: { kind: "poly", points: top(LOTS.managed) } },
  { id: "legacy-lot", label: "The legacy lake lot", shape: { kind: "poly", points: top(LOTS.legacy) } },
  { id: "keybox", label: "The key box", shape: { kind: "rect", rect: silhouette(ST, { c0: KEY_BOX_AT[0] - 0.1, c1: KEY_BOX_AT[0] + 0.3, r0: KEY_BOX_AT[1] - 0.4, r1: KEY_BOX_AT[1] + 0.4, h: 1.9 }, 8) } },
  { id: "keytag", label: "The key tag", shape: { kind: "rect", rect: silhouette(ST, around(KEY_TAG_AT[0], KEY_TAG_AT[1], 0.4, 1.3), 8) } },
  { id: "sign-landing", label: "The landing zone padlock sign", shape: { kind: "rect", rect: silhouette(ST, around(SIGN_LANDING[0], SIGN_LANDING[1], 0.35, 1.2), 10) } },
  { id: "sign-legacy", label: "The legacy lake padlock sign", shape: { kind: "rect", rect: silhouette(ST, around(SIGN_LEGACY[0], SIGN_LEGACY[1], 0.35, 1.2), 10) } },
  { id: "lockers", label: "The volume lockers", shape: { kind: "rect", rect: silhouette(ST, lockerBox, 6) } },
];

const NAMED: Record<string, PlateItem> = {
  connector: { id: "connector", at: KEY_BOX_AT, dx: 56, dy: -54, ring: "var(--success-text)", factory: ["ACCESS CONNECTOR"], technical: [CONNECTOR.name, "managed identity"] },
  credential: { id: "credential", at: KEY_TAG_AT, dx: 30, dy: 74, ring: "var(--success-text)", factory: ["STORAGE CREDENTIAL"], technical: [CREDENTIAL.name, "wraps the access connector"] },
  location: { id: "location", at: [SIGN_LANDING[0], SIGN_LANDING[1], 1.1], dx: -190, dy: -34, ring: "var(--success-text)", factory: ["EXTERNAL LOCATION"], technical: [LANDING.name, "credential + path + grants"] },
  managed: { id: "managed", at: [...inLot("managed", 4.1, 0.2), 0.9], dx: -120, dy: -30, ring: "var(--success-text)", factory: ["MANAGED TABLE"], technical: [ASKS.managed.full, "Unity Catalog picks the path"] },
  external: { id: "external", at: [...inLot("legacy", 3.4, 4.7), 0.4], dx: 40, dy: 10, ring: "var(--success-text)", factory: ["EXTERNAL TABLE"], technical: [ASKS.external.full, SHORT_PATH.external] },
  volume: { id: "volume", at: [LOCKERS[1][0], LOCKERS[1][1], 1.7], dx: 24, dy: -34, ring: "var(--success-text)", factory: ["VOLUME"], technical: [ASKS.volume.full, SHORT_PATH.volume] },
};

function useRecap() {
  const { player } = useSim();
  const release = () => player.release("recap");
  const drop = (target: string) => {
    const s = useEx.getState();
    if (s.picked) placeChip({ chips: CHIPS, chipId: s.picked, targetId: target, placed: s.placed, patch: s.set, release });
  };
  return { drop };
}

function Scene() {
  const placed = useEx((s) => s.placed);
  const picked = useEx((s) => s.picked);
  const done = usePassed([T.recap + 300]) > 0 && placed.length === CHIPS.length;
  const { drop } = useRecap();
  const items: PlateItem[] = placed.map((id) => NAMED[id]);
  return (
    <>
      <World>
        <KeyTag c={KEY_TAG_AT[0]} r={KEY_TAG_AT[1]} h={KEY_TAG_AT[2]} />
        <ManagedCrates />
        <TableSign c={SIGN_AT.managed[0]} r={SIGN_AT.managed[1]} name="SILVER · ORDERS" full={ASKS.managed.full} />
        <LegacyCrates />
        <TableSign c={SIGN_AT.legacy[0]} r={SIGN_AT.legacy[1]} name="BRONZE · SHIPMENTS" full={ASKS.external.full} />
        <LandingContents />
        <CheckRing f={{ c0: 23, c1: 41, r0: 0, r1: 27, h: 0 }} show={done} pad={0.2} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useEx.getState().set({ picked: chip })} onDrop={drop} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const placed = useEx((s) => s.placed);
  const showMe = () => {
    CHIPS.filter((c) => !useEx.getState().placed.includes(c.id)).forEach((c, i) =>
      schedule(() => placeChip({ chips: CHIPS, chipId: c.id, targetId: c.accepts[0], placed: useEx.getState().placed, patch: useEx.getState().set, release: () => player.release("recap") }), 600 + i * 600),
    );
  };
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
  const placed = useEx((s) => s.placed);
  const picked = useEx((s) => s.picked);
  const hint = useEx((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "default", label: "Default", value: "Managed", sub: "Unity Catalog picks the path and runs the lifecycle" },
    { id: "locations", label: "External locations", value: 2, unit: "locations", sub: "landing_zone, legacy_lake · illustrative" },
    { id: "credential", label: "Storage credential", value: CREDENTIAL.name, sub: "shared by both locations" },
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
          onPickUp={(id) => useEx.getState().set({ picked: id, hint: null })}
          hint={hint ?? undefined}
        />
      }
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Yard",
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
  legend: { focal: legendFromDictionary(["key-box", "key-tag", "padlock-sign", "storage-yard", "volume-locker"]), context: [] },
  realNames: REAL_NAMES[9],
};
