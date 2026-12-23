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
import { BUILDINGS } from "../security-office";
import { BOARD_STATION, coveredCount, DOOR_CATALOG, DOOR_SCHEMA, DOORS, FIN_AT, FLOORS, floodSpecs, grant, GROUP, READABLE, SCHEMA } from "./model";
import { Door, Deeds, FinanceGroup, Flood } from "./stage";
import { PANELS, REAL_NAMES } from "./panels";
import { usePriv } from "./store";

/* Step 9 · Recap: groups, the highest sensible level, least privilege. Drop each idea on the part of the board it describes. */

const ST = BOARD_STATION;
const T = { open: 0, recap: 1200, end: 1800 } as const;
const SILVER = FLOORS[1];
const HR = FLOORS[3];
const HR_DOOR = [DOOR_SCHEMA[0], (HR.strip.r0 + HR.strip.r1) / 2, HR.strip.h] as const;
const DEED_AT = [BUILDINGS.contoso.c0 + 0.5, BUILDINGS.contoso.r1 + 0.3, 0] as const;
const GRANTS = [...DOORS, grant("SELECT", SCHEMA)];

const CHIPS: RecapChipRule[] = [
  { id: "group", label: "Grant to a group", objectId: "group-stack", accepts: ["group"], keepLabel: true, hint: "Groups are principals: drop this on the group stack, not on a person or a table." },
  { id: "level", label: "Highest sensible level", objectId: "schema-floor", accepts: ["silver"], keepLabel: true, hint: "The grant sits on the schema floor whose tables share one audience: the filled badge on silver." },
  { id: "least", label: "Least privilege", objectId: "grant-badge", accepts: ["hr"], keepLabel: true, hint: "Least privilege keeps the group out of what it does not need: the hr floor, whose door stays shut." },
  { id: "doors", label: "USE CATALOG + USE SCHEMA", objectId: "turnstile-gate", accepts: ["door-catalog", "door-schema"], keepLabel: true, hint: "Those two are doors on the way to the floor: the open turnstiles in front of silver." },
  { id: "owner", label: "A group owns the objects", objectId: "owner-deed", accepts: ["deed"], keepLabel: true, hint: "Ownership is the deed on the building's door." },
];
/** Where "Show me" drops each chip. */
const SHOW_ME: Record<string, string> = { group: "group", level: "silver", least: "hr", doors: "door-catalog", owner: "deed" };

const top = (f: Footprint): Point[] => [project(ST, f.c0, f.r0, f.h), project(ST, f.c1, f.r0, f.h), project(ST, f.c1, f.r1, f.h), project(ST, f.c0, f.r1, f.h)];
const spot = (c: number, r: number, h: number, rad: number): DropShape => ({ kind: "circle", c: project(ST, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "group", label: "The group stack", shape: spot(FIN_AT[0], FIN_AT[1], 0.6, 26) },
  { id: "silver", label: "The silver floor", shape: { kind: "poly", points: top(SILVER.strip) } },
  { id: "hr", label: "The hr floor", shape: { kind: "poly", points: top(HR.strip) } },
  { id: "door-catalog", label: "The USE CATALOG door", shape: spot(DOOR_CATALOG[0], DOOR_CATALOG[1], 0.8, 30) },
  { id: "door-schema", label: "The USE SCHEMA door", shape: spot(DOOR_SCHEMA[0], DOOR_SCHEMA[1], DOOR_SCHEMA[2] + 0.8, 30) },
  { id: "deed", label: "The owner deed on the building's door", shape: spot(DEED_AT[0], DEED_AT[1], 0.5, 24) },
];

const NAMED: Record<string, PlateItem> = {
  group: { id: "group", at: [FIN_AT[0], FIN_AT[1], 0.9], dx: -50, dy: -46, ring: "var(--success-text)", factory: ["GRANT TO A GROUP"], technical: ["Microsoft Entra ID group", GROUP] },
  level: { id: "level", at: [SILVER.strip.c1, (SILVER.strip.r0 + SILVER.strip.r1) / 2, SILVER.strip.h], dx: 60, dy: -10, ring: "var(--success-text)", factory: ["HIGHEST SENSIBLE LEVEL"], technical: ["SELECT on", SCHEMA] },
  least: { id: "least", at: [HR_DOOR[0], HR_DOOR[1], HR_DOOR[2] + 1.2], dx: 24, dy: -34, ring: "var(--success-text)", factory: ["LEAST PRIVILEGE"], technical: ["No grant on contoso.hr", "for this group"] },
  doors: { id: "doors", at: [DOOR_CATALOG[0], DOOR_CATALOG[1], 1.4], dx: 30, dy: 30, ring: "var(--success-text)", factory: ["BOTH DOORS OPEN"], technical: ["USE CATALOG", "USE SCHEMA"] },
  owner: { id: "owner", at: [DEED_AT[0], DEED_AT[1], 0.6], dx: -150, dy: 20, ring: "var(--success-text)", factory: ["GROUP-OWNED"], technical: ["Owner: group", "data-engineering"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = usePriv.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = usePriv((s) => s.placed);
  const picked = usePriv((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <Deeds owner="data-engineering" kind="group" rooms={false} />
        <FinanceGroup badges={[{ privilege: "USE CATALOG", on: "contoso" }, { privilege: "USE SCHEMA", on: SCHEMA }, { privilege: "SELECT", on: SCHEMA }]} />
        <Flood specs={floodSpecs(GRANTS)} />
        <Door at={DOOR_CATALOG} lamp="open" label="USE CATALOG" />
        <Door at={DOOR_SCHEMA} lamp="open" label="USE SCHEMA" />
        <Door at={HR_DOOR} lamp="denied" label="USE SCHEMA" />
        <CheckRing f={BUILDINGS.contoso} show={done} />
      </World>
      <AnchoredPlates station={ST} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => usePriv.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = usePriv((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !usePriv.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = usePriv((s) => s.placed);
  const picked = usePriv((s) => s.picked);
  const hint = usePriv((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "rows", label: "Grant rows for the group", value: 3, sub: "USE CATALOG, USE SCHEMA, SELECT: however many tables" },
    { id: "reads", label: "Tables the group reads", value: `${coveredCount(GRANTS)} of ${READABLE.length}`, sub: "the schema it needs, nothing more" },
    { id: "owner", label: "Owner that can leave", value: "None", sub: "a group owns the objects" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={9}
      facts={facts}
      times={[T.open, T.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[9])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => usePriv.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step9: StepDef = {
  station: ST,
  zone: "Grant board",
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
  legend: { focal: legendFromDictionary(["group-stack", "schema-floor", "grant-badge", "turnstile-gate", "owner-deed"]), context: [] },
  realNames: REAL_NAMES[9],
};
