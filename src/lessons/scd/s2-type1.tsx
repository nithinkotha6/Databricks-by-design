"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { cardSlot, CUSTOMERS_N1, usePassedEach } from "../change-desk";
import { cityOf, FAB, SLIP_MOVE, SLIP_TAIL, slotOf, ST, TAILSPIN } from "./model";
import { Others, Overwrite, SlipIn, SlipOnCard } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";

/* Step 2 · Mechanism: Type 1. Two slips find their cards by key and overwrite them in place; the old values are not kept anywhere. */

const T = { a0: 400, aTray: 1400, aDone: 2100, b0: 900, bTray: 1900, bDone: 2800, end: 3500 } as const;
const FAB_ROW = CUSTOMERS_N1.find((c) => c.customer_id === FAB)!;
const TAIL_ROW = CUSTOMERS_N1.find((c) => c.customer_id === TAILSPIN)!;

function Scene() {
  const [a, b] = usePassedEach([T.aDone, T.bDone]);
  const [fc, fr] = cardSlot(slotOf(FAB));
  const [tc, tr] = cardSlot(slotOf(TAILSPIN));
  const items: PlateItem[] = [
    { id: "fab", at: [fc, fr, 0.7], dx: -190, dy: -30, ring: a ? "var(--info-text)" : undefined, factory: a ? ["OVERWRITTEN", "OLD ADDRESS GONE"] : ["INVENTORY CARD", "FABRIKAM"], technical: a ? ["UPDATE in place", "no old row kept"] : ["row · customer 3793174", "address: 88 Harbor Rd"] },
    { id: "tail", at: [tc, tr, 0.7], dx: -190, dy: -30, ring: b ? "var(--info-text)" : undefined, factory: b ? ["OVERWRITTEN", "OLD ADDRESS GONE"] : ["INVENTORY CARD", "TAILSPIN"], technical: b ? ["UPDATE in place", "no old row kept"] : ["row · customer 3793190", "address: 19 Palm Way"] },
  ];
  return (
    <>
      <World>
        <Others except={[FAB, TAILSPIN]} />
        <Overwrite id={FAB} name="Fabrikam" from={cityOf(FAB_ROW.address)} to={cityOf(SLIP_MOVE.image.address)} at={T.aDone} />
        <Overwrite id={TAILSPIN} name="Tailspin" from={cityOf(TAIL_ROW.address)} to={cityOf(SLIP_TAIL.image.address)} at={T.bDone} />
        <SlipIn op="U" k="FAB" seq={SLIP_MOVE.seq} t0={T.a0} t1={T.aTray} />
        <SlipOnCard op="U" k="FAB" seq={SLIP_MOVE.seq} slot={slotOf(FAB)} t0={T.aTray} t1={T.aDone} />
        <SlipIn op="U" k="TAI" seq={SLIP_TAIL.seq} t0={T.b0} t1={T.bTray} />
        <SlipOnCard op="U" k="TAI" seq={SLIP_TAIL.seq} slot={slotOf(TAILSPIN)} t0={T.bTray} t1={T.bDone} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const again = () => {
    player.reset();
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Old addresses kept" value="0" />
      <ControlsOverlay>
        <ControlButton onClick={again}>Run it again</ControlButton>
        <ShowMeLink onClick={again} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const [a, b] = usePassedEach([T.aDone, T.bDone]);
  const changed = Number(a) + Number(b);
  const facts: Fact[] = [
    { id: "changed", label: "Cards overwritten", value: changed, unit: changed === 1 ? "card" : "cards", sub: "each in its own place", live: changed < 2 },
    { id: "rows", label: "Rows in the table", value: 7, sub: "unchanged: Type 1 never adds a row" },
    { id: "kept", label: "Old addresses kept", value: 0, sub: "the past is gone from the table", better: "lower" },
    { id: "ask", label: "Can it answer “as of March 1”?", value: "No", sub: "only today's address exists" },
  ];
  const log = useTimedLog("s2", [
    { at: T.a0, line: PANELS[2].log[0] },
    { at: T.b0, line: PANELS[2].log[1] },
    { at: T.bDone, line: PANELS[2].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Type 1",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "first", label: "First slip", at: T.a0 },
      { id: "second", label: "Second slip", at: T.b0 },
      { id: "done", label: "Overwritten", at: T.bDone },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["record", "change-slip", "reconciliation-desk"]), context: [] },
  realNames: REAL_NAMES[2],
};
