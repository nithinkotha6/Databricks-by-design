"use client";

import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { BINDER_A_AT, BINDER_B_AT, DIFF_F, keyTag } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { SnapshotCard } from "./cards";
import { DELETED_KEY, DIFF, SNAP, SNAPT, snapEnd } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { SnapshotRun } from "./run";
import { useCdc } from "./store";
import { ST } from "./world";

/* Step 2 · Mechanism — a full snapshot rides in on the cart; only the diff machine, with yesterday's binder, can say what changed and that a row is gone. */

const END = snapEnd(DIFF.length);
const DIFF_AT: [number, number, number] = [(DIFF_F.c0 + DIFF_F.c1) / 2, (DIFF_F.r0 + DIFF_F.r1) / 2, 1.5];

function Scene() {
  const prior = useCdc((s) => s.prior);
  const done = usePassed([SNAPT.printed + DIFF.length * SNAPT.gap]) > 0;
  const items: PlateItem[] = [
    { id: "n", at: [BINDER_B_AT[0], BINDER_B_AT[1], 0.6], dx: -280, dy: 40, factory: ["SNAPSHOT N", "EVERY ROW, NOT WHAT CHANGED"], technical: ["Full snapshot", `${SNAP.rowsNow} rows tonight`] },
    ...(prior ? [{ id: "n1", at: [BINDER_A_AT[0], BINDER_A_AT[1], 0.6] as const, dx: -280, dy: -40, factory: ["SNAPSHOT N-1", "LAST NIGHT'S BINDER, KEPT"], technical: ["Previous snapshot", `${SNAP.rowsPrev} rows`] }] : []),
    {
      id: "diff",
      at: DIFF_AT,
      dx: 40,
      dy: -60,
      factory: prior ? ["DIFF MACHINE", "NET CHANGE ONLY: NO REAL SEQUENCE"] : ["DIFF MACHINE", "NOTHING TO COMPARE WITH"],
      technical: prior ? ["Snapshot diff", "compares by key; seq is only a count"] : ["Snapshot diff", "needs both snapshots"],
    },
  ];
  return (
    <>
      <World>
        <SnapshotRun key={String(prior)} prior={prior} slips={DIFF} />
      </World>
      <AnchoredPlates station={ST.snap} items={items} />
      <Screen>
        <SnapshotCard prior={prior} done={done} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const prior = useCdc((s) => s.prior);
  const set = useCdc((s) => s.set);
  const restart = (p: boolean) => {
    player.reset();
    set({ prior: p });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Changes found" value={prior ? `${DIFF.length}` : "none: no N-1"} />
      <ControlsOverlay>
        <ControlSegmented<"keep" | "bin">
          label="Yesterday's binder"
          value={prior ? "keep" : "bin"}
          onChange={(v) => restart(v === "keep")}
          options={[
            { value: "keep", label: "Keep N-1" },
            { value: "bin", label: "Throw away" },
          ]}
        />
        <ControlButton onClick={() => restart(prior)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const prior = useCdc((s) => s.prior);
  const facts: Fact[] = [
    { id: "sent", label: "Rows sent tonight", value: SNAP.rowsNow, sub: "the whole table, every night" },
    { id: "changed", label: "Changed or new rows", value: SNAP.changed, sub: "the rest were re-sent for nothing" },
    { id: "deleted", label: `Delete of ${keyTag(DELETED_KEY)}`, value: prior ? "Found by diff" : "Not found", sub: prior ? "the row is missing from N" : "without N-1 it is just a missing row" },
    { id: "log", label: "Log slips, same day", value: SNAP.logSlips, sub: `a diff finds ${DIFF.length}: it sees the net change` },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[0, SNAPT.arrive, SNAPT.printed + DIFF.length * SNAPT.gap]} />;
}

export const step2: StepDef = {
  station: ST.snap,
  zone: "Snapshot",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "cart", label: "Cart leaves", at: SNAPT.go },
      { id: "compare", label: "Compare", at: SNAPT.compare },
      { id: "slips", label: "Slips printed", at: SNAPT.printed },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["snapshot-binder", "delivery-cart", "diff-machine", "change-slip"]), context: [] },
  realNames: REAL_NAMES[2],
};
