"use client";

import { usePassed, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { ChangeSlip, HallBase, intoDesk, Mover, usePassedEach } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LEAD, PACES, RIDE, emitAt, streamEnd, STREAM } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useCdc, type Pace } from "./store";
import { ST } from "./world";

/* Step 1 · Setup — the source emits numbered change slips onto the belt, one per change; the busier the source, the more slips. */

const slipsOf = (pace: Pace) => STREAM.slice(0, PACES[pace].count);

function Scene() {
  const pace = useCdc((s) => s.pace);
  const slips = slipsOf(pace);
  const arrived = usePassedEach(slips.map((_, i) => emitAt(i, pace) + RIDE));
  const [started, ended] = usePassedEach([LEAD, streamEnd(pace)]);
  const inTray = Math.min(4, arrived.filter(Boolean).length);
  const items: PlateItem[] = [
    { id: "source", at: [2.2, 6, 1.7], dx: -40, dy: -70, factory: ["THE SOURCE DATABASE", "ROWS CHANGE ALL DAY"], technical: ["SQL Server source table", "every committed change is logged"] },
    { id: "belt", at: [12, 8, 0.3], dx: -60, dy: 90, factory: ["ONE CHANGE, ONE SLIP", "NUMBERED, ON THE BELT"], technical: ["Change record", "operation · key · sequence · row image"] },
    { id: "desk", at: [23.7, 8, 1.2], dx: -30, dy: -78, factory: ["THE DESK", "SLIPS WAIT IN THE IN TRAY"], technical: ["Target table side", "applying them is lesson 08.02"] },
  ];
  return (
    <>
      <World>
        <HallBase source={{ emitting: started && !ended }} desk={{ inTray }} />
        {slips.map((s, i) => (
          <Mover key={`${pace}-${s.id}`} path={intoDesk()} t0={emitAt(i, pace)} t1={emitAt(i, pace) + RIDE} ease={false} showAfter={false}>
            <ChangeSlip op={s.op} k={s.key} seq={s.seq} />
          </Mover>
        ))}
      </World>
      <AnchoredPlates station={ST.wide} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const pace = useCdc((s) => s.pace);
  const set = useCdc((s) => s.set);
  const slips = slipsOf(pace);
  const sent = usePassedEach(slips.map((_, i) => emitAt(i, pace))).filter(Boolean).length;
  const restart = (p: Pace) => {
    player.reset();
    set({ pace: p });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Slips sent" value={`${sent} of ${slips.length}`} />
      <ControlsOverlay>
        <ControlSegmented<Pace>
          label="Source pace"
          value={pace}
          onChange={restart}
          options={[
            { value: "quiet", label: PACES.quiet.label },
            { value: "busy", label: PACES.busy.label },
          ]}
        />
        <ControlButton onClick={() => restart(pace)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const pace = useCdc((s) => s.pace);
  const slips = slipsOf(pace);
  const count = (op: string) => slips.filter((s) => s.op === op).length;
  const keys = new Set(slips.map((s) => s.key)).size;
  const done = usePassed([streamEnd(pace)]) > 0;
  const facts: Fact[] = [
    { id: "slips", label: "Slips sent", value: slips.length, sub: "illustrative, numbered in order" },
    { id: "ops", label: "Inserts · updates · deletes", value: `${count("I")} · ${count("U")} · ${count("D")}`, sub: "one slip per change" },
    { id: "keys", label: "Orders touched", value: keys, sub: "some orders change more than once" },
    { id: "state", label: "Belt", value: done ? "Slips at the desk" : "Slips riding", sub: "from the source to the desk" },
  ];
  return <MigPanel specs={PANELS} n={1} facts={facts} times={[0, LEAD, streamEnd(pace) - 600]} />;
}

export const step1: StepDef = {
  station: ST.wide,
  zone: "Source",
  script: {
    duration: streamEnd("busy") + 800,
    speeds: [1, 2],
    beats: [
      { id: "source", label: "Source", at: 0 },
      { id: "slips", label: "Slips ride", at: LEAD },
      { id: "desk", label: "At the desk", at: streamEnd("quiet") - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["source-depot", "change-slip", "conveyor-belt", "reconciliation-desk"]), context: [] },
  realNames: REAL_NAMES[1],
};
