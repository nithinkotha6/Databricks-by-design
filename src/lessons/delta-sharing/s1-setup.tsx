"use client";

import { ControlButton, ControlsOverlay, AnchoredPlates, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { MigPanel } from "../migration/panel";
import { DOMAIN_IDS, DOMAINS, PROVIDER, RECIPIENTS, ROAD_R, WINDOW_AT, domainFlagAt, truckLane } from "../campus-blueprint";
import { PANELS, REAL_NAMES } from "./panels";
import { along, RecipientTruck } from "./parts";
import { ST, T1 } from "./model";
import { useShare } from "./store";

/* Step 1 · Setup: one lakehouse, many readers. A partner truck drives to the provider's pickup window; three domains keep their own data. */

const STN = ST.all;
const KEYS = along(truckLane("approach"), T1.truck, T1.arrive);

function Scene() {
  const recipient = useShare((s) => s.recipient);
  const rec = RECIPIENTS[recipient];
  const arrived = usePassed([T1.arrive]) > 0;
  const domains = usePassed([T1.domains]) > 0;
  const flag = domainFlagAt("sales");
  const items: PlateItem[] = [
    { id: "yard", at: [65.5, 10.2, 0.9], dx: -250, dy: 70, factory: ["CONTOSO'S STORAGE YARD"], technical: [`${PROVIDER.storage} (ADLS)`] },
    { id: "window", at: [WINDOW_AT[0], WINDOW_AT[1], 1.5], dx: -190, dy: -64, factory: ["PICKUP WINDOW"], technical: ["a Delta Sharing share"] },
    ...(arrived ? [{ id: "truck", at: [71.4, ROAD_R, 1.2] as const, dx: 24, dy: -52, factory: ["PARTNER TRUCK"], technical: [`recipient: ${rec.name}`] } satisfies PlateItem] : []),
    ...(domains ? [{ id: "domains", at: [flag[0], flag[1], flag[2] + 1.6] as const, dx: 26, dy: -28, factory: ["DOMAINS", "SALES · FINANCE · SUPPLY CHAIN"], technical: ["catalogs of one metastore", "illustrative domains"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <RecipientTruck keys={KEYS} name={rec.name.split(" ")[0]} />
      </World>
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  return (
    <>
      <MiniOverlay label="Recipient" value={RECIPIENTS.fabrikam.name} />
      <ControlsOverlay>
        <ControlButton onClick={() => player.replay()}>Send the truck again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "provider", label: "Provider", value: PROVIDER.name, sub: `data in ${PROVIDER.storage}` },
    { id: "recipient", label: "Recipient", value: RECIPIENTS.fabrikam.name.split(" ")[0], sub: "illustrative partner" },
    { id: "domains", label: "Domains", value: DOMAIN_IDS.length, sub: DOMAIN_IDS.map((d) => DOMAINS[d].name).join(", ") },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[200, T1.arrive, T1.domains]} />;
}

export const step1: StepDef = {
  station: STN,
  zone: "One lakehouse",
  script: {
    duration: T1.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "yard", label: "The yard", at: 0 },
      { id: "truck", label: "The truck", at: T1.truck },
      { id: "domains", label: "The domains", at: T1.domains },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["pickup-window", "partner-truck", "storage-yard", "domain-flag", "catalog-building"]), context: [] },
  realNames: REAL_NAMES[1],
};
