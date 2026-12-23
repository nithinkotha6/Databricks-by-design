"use client";

import { useEffect } from "react";
import { RecapCheckCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useGate, usePassed, useSim } from "@/sim/context";
import { project } from "@/sim/iso";
import { CheckRing } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, RecapDropLayer, recapOf, silhouette, type DropTarget, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { placeChip, type RecapChipRule } from "../recap";
import { PickupTicket, PROVIDER_F, PROVIDER_YARD, RECIPIENTS, ROAD_R, WINDOW_AT, domainFlagAt } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { RecipientTruck, type Key } from "./parts";
import { ST, T8 } from "./model";
import { useShare } from "./store";

/* Step 8 · Recap: share live data, not copies. Drop each idea on the object it describes. */

const STN = ST.all;
const TRUCK_AT = [80.5, ROAD_R] as const;
const TICKET_AT = [75.6, ROAD_R, 1.4] as const;
const TRUCK_KEYS: Key[] = [[0, TRUCK_AT[0], TRUCK_AT[1], 0.05], [1, TRUCK_AT[0], TRUCK_AT[1], 0.05]];
const FLAG = domainFlagAt("sales");

const CHIPS: RecapChipRule[] = [
  { id: "share", label: "A named set of tables, views and volumes", objectId: "pickup-window", accepts: ["window"], keepLabel: true, hint: "That is the share: the provider's pickup window." },
  { id: "recipient", label: "Queries with its own compute", objectId: "partner-truck", accepts: ["truck"], keepLabel: true, hint: "The recipient brings its own compute: the partner truck." },
  { id: "url", label: "Short-lived: opens one file, then expires", objectId: "pickup-ticket", accepts: ["ticket"], keepLabel: true, hint: "A pre-signed URL is the pickup ticket with its countdown." },
  { id: "yard", label: "Where the one copy of the data stays", objectId: "storage-yard", accepts: ["yard"], keepLabel: true, hint: "The data never leaves the provider's storage: the yard." },
  { id: "domain", label: "Owns a catalog and publishes a data product", objectId: "domain-flag", accepts: ["domain"], keepLabel: true, hint: "A domain is a team with its own catalog: the flag on its building." },
];
const SHOW_ME: Record<string, string> = { share: "window", recipient: "truck", url: "ticket", yard: "yard", domain: "domain" };

const spot = (c: number, r: number, h: number, rad: number): DropTarget["shape"] => ({ kind: "circle", c: project(STN, c, r, h), r: rad });
const TARGETS: DropTarget[] = [
  { id: "window", label: "The pickup window", shape: spot(WINDOW_AT[0], WINDOW_AT[1], 0.8, 20) },
  { id: "truck", label: "The partner truck", shape: spot(TRUCK_AT[0], TRUCK_AT[1], 0.6, 22) },
  { id: "ticket", label: "The pickup ticket", shape: spot(TICKET_AT[0], TICKET_AT[1], TICKET_AT[2] + 0.5, 22) },
  { id: "yard", label: "The storage yard", shape: { kind: "rect", rect: silhouette(STN, PROVIDER_YARD) } },
  { id: "domain", label: "The domain building", shape: spot(FLAG[0], FLAG[1], FLAG[2] + 0.9, 24) },
];

const NAMED: Record<string, PlateItem> = {
  share: { id: "share", at: [WINDOW_AT[0], WINDOW_AT[1], 1.5], dx: -170, dy: -40, ring: "var(--success-text)", factory: ["THE SHARE"], technical: ["tables, views, volumes"] },
  recipient: { id: "recipient", at: [TRUCK_AT[0], TRUCK_AT[1], 1.2], dx: 10, dy: -48, ring: "var(--success-text)", factory: ["THE RECIPIENT"], technical: ["its own compute"] },
  url: { id: "url", at: [TICKET_AT[0], TICKET_AT[1], TICKET_AT[2] + 0.8], dx: -60, dy: -62, ring: "var(--success-text)", factory: ["PRE-SIGNED URL"], technical: ["short-lived, one file"] },
  yard: { id: "yard", at: [65.5, 10.2, 0.9], dx: -250, dy: 70, ring: "var(--success-text)", factory: ["ONE COPY, IN PLACE"], technical: ["the provider's ADLS"] },
  domain: { id: "domain", at: [FLAG[0], FLAG[1], FLAG[2] + 1.6], dx: 26, dy: -28, ring: "var(--success-text)", factory: ["A DOMAIN"], technical: ["catalog + data product"] },
};

function usePlace() {
  const { player } = useSim();
  return (chipId: string, targetId: string) => {
    const s = useShare.getState();
    placeChip({ chips: CHIPS, chipId, targetId, placed: s.placed, patch: (p) => s.set(p), release: () => player.release("recap") });
  };
}

function Scene() {
  const placed = useShare((s) => s.placed);
  const picked = useShare((s) => s.picked);
  const place = usePlace();
  // A picked-up chip sends the keyboard to the first drop target: Tab moves between targets, Enter drops.
  useEffect(() => {
    if (picked) document.querySelector<SVGElement>('[aria-label$="drop here"]')?.focus();
  }, [picked]);
  const done = usePassed([T8.recap + 200]) > 0 && placed.length === CHIPS.length;
  return (
    <>
      <World>
        <RecipientTruck keys={TRUCK_KEYS} name={RECIPIENTS.fabrikam.name.split(" ")[0]} />
        <PickupTicket c={TICKET_AT[0]} r={TICKET_AT[1]} h={TICKET_AT[2]} progress={0.7} />
        <CheckRing f={PROVIDER_F} show={done} />
      </World>
      <AnchoredPlates station={STN} items={placed.flatMap((id) => (NAMED[id] ? [NAMED[id]] : []))} />
      <Screen>
        <RecapDropLayer targets={TARGETS} picked={picked} onPick={(chip) => useShare.getState().set({ picked: chip })} onDrop={(id) => picked && place(picked, id)} />
      </Screen>
    </>
  );
}

function Overlays() {
  const placed = useShare((s) => s.placed);
  const place = usePlace();
  const schedule = useSchedule();
  const showMe = () => CHIPS.filter((c) => !useShare.getState().placed.includes(c.id)).forEach((c, i) => schedule(() => place(c.id, SHOW_ME[c.id]), 500 + i * 600));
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
  const placed = useShare((s) => s.placed);
  const picked = useShare((s) => s.picked);
  const hint = useShare((s) => s.hint);
  const { waiting } = useGate("recap");
  const facts: Fact[] = [
    { id: "recap", label: "Your recap", value: `${placed.length}/${CHIPS.length} placed`, sub: `from 0/${CHIPS.length}`, live: waiting },
    { id: "copies", label: "Copies made for a recipient", value: 0, sub: "it reads the provider's files in place" },
    { id: "life", label: "A pre-signed URL lasts", value: "Up to 1 hour", sub: "per the docs" },
    { id: "pays", label: "Recipient pays for", value: "Its compute", sub: "the provider keeps the storage bill" },
  ];
  return (
    <MigPanel
      specs={PANELS}
      n={8}
      facts={facts}
      times={[T8.recap - 1000, T8.end]}
      action={<RecapCheckCard instruction={recapOf(PANELS[8])} chips={CHIPS} placed={placed} pickedUp={picked} onPickUp={(id) => useShare.getState().set({ picked: id, hint: null })} hint={hint ?? undefined} />}
    />
  );
}

export const step8: StepDef = {
  station: STN,
  zone: "Live, not copied",
  script: {
    duration: T8.end,
    speeds: [1, 2],
    beats: [
      { id: "open", label: "Open", at: 0 },
      { id: "recap", label: "Recap", at: T8.recap, gate: "recap" },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pickup-window", "partner-truck", "pickup-ticket", "storage-yard", "domain-flag"]), context: [] },
  realNames: REAL_NAMES[8],
};
