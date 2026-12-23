"use client";

import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { cardSlot } from "../change-desk";
import { cityOf, FAB, SLIP_MOVE, ST } from "./model";
import { Others, Overwrite, SlipIn, SlipOnCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScd, type Ask } from "./store";

/* Step 1 · Setup: does history matter? A change slip overwrites the card; then two questions are asked of a table that kept nothing. */

const T = { slip: 500, tray: 1800, done: 2800, end: 3600 } as const;
const OLD = "88 Harbor Rd, Seattle WA";
const NEW = SLIP_MOVE.image.address;

function Scene() {
  const ask = useScd((s) => s.ask);
  const done = usePassed([T.done]) > 0;
  const [c, r] = cardSlot(0);
  const items: PlateItem[] = [
    { id: "card", at: [c, r, 0.7], dx: -190, dy: -30, factory: ["INVENTORY CARD", "FABRIKAM"], technical: ["row · customer 3793174", "contoso.silver.customers"] },
    ...(done && ask === "now"
      ? [{ id: "ans", at: [c + 1.2, r + 0.2, 0.7], dx: 40, dy: -50, ring: "var(--success-text)", factory: ["TODAY: PORTLAND OR", "THE CARD ANSWERS"], technical: ["current address", NEW] } satisfies PlateItem]
      : []),
    ...(done && ask === "march"
      ? [{ id: "ans", at: [c + 1.2, r + 0.2, 0.7], dx: 40, dy: -50, ring: "var(--danger-text)", factory: ["MARCH 1: NO ANSWER", "THE OLD ADDRESS IS GONE"], technical: ["as of 2026-03-01: no row", "overwritten, not kept"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <World>
        <Others except={[FAB]} />
        <Overwrite id={FAB} name="Fabrikam" from={cityOf(OLD)} to={cityOf(NEW)} at={T.done} />
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE.seq} t0={T.slip} t1={T.tray} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE.seq} slot={0} t0={T.tray} t1={T.done} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const ask = useScd((s) => s.ask);
  const set = useScd((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ ask: "now" });
    schedule(() => set({ ask: "march" }), 1800);
  };
  return (
    <>
      <MiniOverlay label="Old addresses kept" value="0" />
      <ControlsOverlay>
        <ControlSegmented<Ask>
          label="Ask the table"
          value={ask}
          onChange={(v) => set({ ask: v })}
          options={[
            { value: "now", label: "Today" },
            { value: "march", label: "As of Mar 1" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const ask = useScd((s) => s.ask);
  const done = usePassed([T.done]) > 0;
  const facts: Fact[] = [
    { id: "cards", label: "Cards for Fabrikam", value: 1, sub: "one row per customer" },
    { id: "addr", label: "Address on the card", value: done ? "501 Oak Ave" : "88 Harbor Rd", sub: done ? "overwritten by the slip" : "before the slip", live: !done },
    { id: "kept", label: "Old addresses kept", value: 0, sub: "nothing remembers them" },
    { id: "ask", label: ask === "now" ? "Where is Fabrikam today?" : "Where was it on March 1?", value: !done ? "—" : ask === "now" ? "Portland OR" : "No answer", sub: !done ? "after the slip" : ask === "now" ? "the card holds it" : "the old row was overwritten" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[T.slip, T.tray, T.done]} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Customers",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "slip", label: "Slip arrives", at: T.slip },
      { id: "file", label: "Filed", at: T.tray },
      { id: "overwrite", label: "Overwritten", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["record", "change-slip", "reconciliation-desk"]), context: [] },
  realNames: REAL_NAMES[1],
};
