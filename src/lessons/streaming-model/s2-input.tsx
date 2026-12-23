"use client";

import { IntakeBase, usePassedEach } from "../conveyor-hall";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { FILE_ROWS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream } from "./store";
import { ST_INTAKE, tickC } from "./world";

/* Step 2 · Mechanism — the input table only grows at its east end: each file adds 24 rows and one offset tick; the learner can keep dropping files. */

const FILE_AT = [900, 2700, 4500, 6300, 8100] as const;
const T = { end: 9600 } as const;
const MAX_EXTRA = 5;
const REAL_FILES = FILE_AT.length;

function useLanded() {
  const extra = useStream((s) => s.extra);
  const passed = usePassedEach(FILE_AT);
  return passed.filter(Boolean).length + extra;
}

function Scene() {
  const n = useLanded();
  const all = REAL_FILES + MAX_EXTRA;
  const ticks = Array.from({ length: n }, (_, k) => ({ c: tickC(k, all), n: k }));
  const last = Math.max(0, n - 1);
  const items: PlateItem[] = [
    { id: "source", at: [1.6, 6, 0.9], dx: 10, dy: -30, factory: ["BRONZE TABLE", "THE STREAM'S SOURCE"], technical: ["contoso.bronze.orders", "source table"] },
    { id: "table", at: [6.5, 3.3, 0.5], dx: 20, dy: -60, factory: ["INPUT TABLE", "ONLY EVER GROWS AT THIS END"], technical: ["Unbounded input table", "rows are only appended"] },
    ...(n > 0 ? [{ id: "tick", at: [tickC(last, all), 7.42, 0.5] as const, dx: -30, dy: 48, factory: [`OFFSET ${last}`, "A POSITION IN THE SOURCE"], technical: [`logOffset ${last}`, "position in the source"] }] : []),
  ];
  return (
    <>
      <World>
        <IntakeBase source="table" belt="running" fill={Math.min(0.97, 0.08 + n * 0.09)} ticks={ticks} />
      </World>
      <AnchoredPlates station={ST_INTAKE} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const n = useLanded();
  const extra = useStream((s) => s.extra);
  const set = useStream((s) => s.set);
  const drop = () => set({ extra: Math.min(MAX_EXTRA, useStream.getState().extra + 1) });
  const showMe = () => [0, 700, 1400].forEach((ms) => schedule(drop, ms));
  return (
    <>
      <MiniOverlay label="Rows in the input table" value={(n * FILE_ROWS).toLocaleString("en-US")} />
      <ControlsOverlay>
        <ControlButton onClick={drop} disabled={extra >= MAX_EXTRA}>
          Drop a file
        </ControlButton>
        <ControlButton onClick={() => set({ extra: 0 })} disabled={extra === 0}>
          Remove the extras
        </ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const n = useLanded();
  const facts: Fact[] = [
    { id: "rows", label: "Rows in the table", value: (n * FILE_ROWS).toLocaleString("en-US"), sub: `${n} files of ${FILE_ROWS} rows`, live: true },
    { id: "offset", label: "Latest offset", value: n > 0 ? n - 1 : "none", sub: "logOffset: a position, not a row count" },
    { id: "updated", label: "Rows changed after landing", value: 0, sub: "the table is only ever appended to" },
    { id: "kept", label: "What the engine keeps", value: "An offset", sub: "not the rows it has already read" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[0, FILE_AT[0], FILE_AT[2]]} />;
}

export const step2: StepDef = {
  station: ST_INTAKE,
  zone: "Intake",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "table", label: "Input table", at: 0 },
      { id: "files", label: "Files land", at: FILE_AT[0] },
      { id: "grows", label: "It grows", at: FILE_AT[4] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "offset-tick", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[2],
};
