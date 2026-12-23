"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BRONZE_BAY, DOORBELL_AT, STATIONS, SUPPLIER, usePassedEach } from "../receiving-docks";
import { PANELS, REAL_NAMES } from "./panels";
import { CRATE_STAGGER, CRATE_TRAVEL, TRUCK_HOME, TRUCK_UNLOAD, TruckRun } from "./parts";
import { useIngest } from "./store";

/* Step 5 · Mechanism: a Lakeflow Connect managed connector pulls changes from a SQL Server table. First run: all selected data. Later runs: the changes. */

const ST = STATIONS.campus;
const GO = 600;
const ARRIVE = 4000;
const END = 9200;

type Run = "first" | "next";

/** Illustrative row counts of the two runs. */
const ROWS: Record<Run, number> = { first: 1_000_000, next: 312 };
const CRATES: Record<Run, number> = { first: 5, next: 1 };
const lastOf = (run: Run) => ARRIVE + 200 + (CRATES[run] - 1) * CRATE_STAGGER + CRATE_TRAVEL;

function Scene() {
  const run = useIngest((s) => s.run);
  const [arrived, done] = usePassedEach([ARRIVE, lastOf(run)]);
  const door = DOORBELL_AT(3);
  const items: PlateItem[] = [
    { id: "src", at: [(SUPPLIER.c0 + SUPPLIER.c1) / 2, (SUPPLIER.r0 + SUPPLIER.r1) / 2, SUPPLIER.h], dx: -40, dy: 70, factory: ["THE SOURCE", "TRACKS ITS OWN CHANGES"], technical: ["SQL Server", "change tracking or CDC enabled"] },
    {
      id: "truck",
      at: [door[0], door[1], door[2]],
      dx: 16,
      dy: -52,
      factory: ["SUPPLIER TRUCK", run === "first" ? "FIRST RUN: ALL SELECTED DATA" : "NEXT RUN: ONLY THE CHANGES"],
      technical: ["Lakeflow Connect managed connector", run === "first" ? "first run: all the selected data" : "later runs: changes since the last run, when possible"],
    },
    { id: "rows", at: [(BRONZE_BAY.c0 + BRONZE_BAY.c1) / 2, BRONZE_BAY.r0, BRONZE_BAY.h], dx: -80, dy: -60, ring: "var(--focus-ring)", factory: [`${ROWS[run].toLocaleString("en-US")} ROWS MOVED`], technical: [`${ROWS[run].toLocaleString("en-US")} rows moved`, "illustrative count"] },
  ];
  return (
    <>
      <World>
        <TruckRun go={GO} arrive={ARRIVE} crates={CRATES[run]} small={run === "next"} />
      </World>
      <AnchoredPlates station={ST} items={items} show={(p) => (p.id === "truck" ? arrived : p.id === "rows" ? done : true)} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const run = useIngest((s) => s.run);
  const set = useIngest((s) => s.set);
  const restart = (r: Run) => {
    player.reset();
    set({ run: r });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows moved (illustrative)" value={ROWS[run].toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlSegmented<Run>
          label="Pipeline run"
          value={run}
          onChange={restart}
          options={[
            { value: "first", label: "First run" },
            { value: "next", label: "Next run" },
          ]}
        />
        <ControlButton onClick={() => restart(run)}>Run again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const run = useIngest((s) => s.run);
  const [, done] = usePassedEach([ARRIVE, lastOf(run)]);
  const facts: Fact[] = [
    { id: "rows", label: "Rows moved this run", value: done ? ROWS[run].toLocaleString("en-US") : "—", sub: run === "first" ? "illustrative: all the selected data" : "illustrative: only what changed", live: !done },
    { id: "files", label: "Landing files you manage", value: "None", sub: "a staging volume holds extracts for a while" },
    { id: "needs", label: "The source needs", value: "Change tracking or CDC", sub: "set up on SQL Server before the first run" },
    { id: "state", label: "Release state", value: "Check it first", sub: "connectors are in various release states" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[GO, ARRIVE, lastOf(run), ARRIVE + TRUCK_UNLOAD + TRUCK_HOME]} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Supplier truck",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "leave", label: "Truck leaves", at: GO },
      { id: "unload", label: "Unloads", at: ARRIVE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["supplier-truck", "receiving-dock", "crate", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[5],
};
