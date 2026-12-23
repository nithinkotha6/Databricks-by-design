"use client";

import { useTransform } from "framer-motion";
import { usePassed, useSim, useSweptView, useT } from "@/sim/context";
import { project } from "@/sim/iso";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COLUMNS, fmtInt, ROWS } from "../ledger-room/artifacts";
import { CsvTwin, CSV_TWIN_BOX, ParquetCrate, PQ_BOX } from "./bench";
import { CrateLens, PauseAmbient, useLens } from "./lens";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet, type Layout } from "./store";
import { ACT, actTime, cellsRead, LayoutTapes, litAt, SECOND_ACT, TAPES_END, TOTAL_CELLS, useCountPassed } from "./tapes";
import { TAPE_COLUMNS, TAPE_ROWS } from "./data";
import { LENS, STATIONS } from "./world";

/* Step 2 · Mechanism — row layout vs columnar layout: the same four orders, laid on a tape two ways. */

const ST = STATIONS.bench;
const CELLS_AT = (layout: Layout) => Array.from({ length: TOTAL_CELLS }, (_, i) => litAt(layout, Math.floor(i / TAPE_COLUMNS.length), i % TAPE_COLUMNS.length)).filter((v): v is number => v !== null);

/** The layout on show, the act's clock, how far the act is shifted on the playhead, and how many cells the head has read so far. */
function useTapes() {
  const pick = useParquet((s) => s.layout);
  const t = useT();
  const second = usePassed([SECOND_ACT]) > 0;
  const layout: Layout = pick ?? (second ? "columns" : "rows");
  // The automatic second act replays the tape from the playhead's SECOND_ACT; a chosen layout plays once from 0.
  const shift = pick === null && second ? SECOND_ACT - ACT.grid : 0;
  // A choice always restarts the step, so the clock reads it from the store when it computes (not from a render-time closure).
  const clock = useTransform(t, (v) => actTime(v, useParquet.getState().layout));
  const read = useCountPassed(t, CELLS_AT(layout).map((a) => a + shift));
  return { pick, layout, clock, shift, read };
}

function Scene() {
  const { layout, clock, shift } = useTapes();
  const lens = useLens(true);
  const technical = useSweptView(LENS.cx) === "technical";
  const target = project(ST, ...(layout === "rows" ? ([(CSV_TWIN_BOX.c0 + CSV_TWIN_BOX.c1) / 2, (CSV_TWIN_BOX.r0 + CSV_TWIN_BOX.r1) / 2, CSV_TWIN_BOX.h] as const) : ([(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h] as const)));
  const items: PlateItem[] = [
    { id: "pq", at: [(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h], dx: -64, dy: -34, ring: layout === "columns" ? "var(--focus-ring)" : undefined, factory: ["SILVER CRATE"], technical: ["Parquet file", "column-major"] },
    { id: "csv", at: [(CSV_TWIN_BOX.c0 + CSV_TWIN_BOX.c1) / 2, (CSV_TWIN_BOX.r0 + CSV_TWIN_BOX.r1) / 2, 0], dx: -12, dy: 52, ring: layout === "rows" ? "var(--focus-ring)" : undefined, factory: ["KRAFT CRATE"], technical: ["CSV file", "row-major"] },
  ];
  return (
    <>
      <World>
        <PauseAmbient on={lens.open}>
          <ParquetCrate selected={layout === "columns"} onOpen={lens.show} />
          <CsvTwin selected={layout === "rows"} />
        </PauseAmbient>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CrateLens open={lens.open} onClose={lens.close} target={target} label="Inside the crate: the same orders in row layout and in column layout">
          <LayoutTapes layout={layout} clock={clock} shift={shift} technical={technical} />
        </CrateLens>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { pick, layout, read } = useTapes();
  const set = useParquet((s) => s.set);
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: Layout | null) => {
    player.reset();
    set({ layout: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cells read" value={`${read} of ${TOTAL_CELLS}`} />
      <ControlsOverlay>
        <ControlSegmented<Layout>
          label="What-if · Layout"
          value={layout}
          onChange={(v) => restart(v)}
          options={[
            { value: "rows", label: "Rows" },
            { value: "columns", label: "Columns" },
          ]}
        />
        <ControlButton onClick={() => restart(pick)}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart(layout === "rows" ? "columns" : "rows")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { pick, layout, read } = useTapes();
  const done = read >= cellsRead(layout);
  const facts: Fact[] = [
    { id: "cells", label: "Cells read for avg(price)", value: `${read} of ${TOTAL_CELLS}`, sub: layout === "rows" ? "by row layout" : "by column layout", whatIf: `${cellsRead(layout === "rows" ? "columns" : "rows")} of ${TOTAL_CELLS} by ${layout === "rows" ? "column" : "row"}`, live: !done, better: "lower" },
    { id: "records", label: "Records", value: TAPE_ROWS.length, sub: "in the sample" },
    { id: "columns", label: "Columns", value: TAPE_COLUMNS.length, sub: "in the sample" },
    { id: "crate", label: "The crate", value: `${fmtInt(ROWS)} × ${COLUMNS.length}`, sub: "rows × columns" },
  ];
  const l = PANELS[2].log;
  const rowsLine = l[1];
  const colsLine = l[2];
  const log = useTimedLog("s2", [
    { at: 0, line: l[0] },
    { at: pick === "columns" ? undefined : ACT.grid, line: rowsLine },
    { at: pick === "rows" ? undefined : pick === "columns" ? ACT.grid : SECOND_ACT, line: colsLine },
    {
      at: pick ? ACT.scan : TAPES_END - 300,
      line: pick === "rows" ? `✓ avg(price): ${cellsRead("rows")} cells by row` : pick === "columns" ? `✓ avg(price): ${cellsRead("columns")} cells by column` : `✓ avg(price): ${cellsRead("rows")} cells by row, ${cellsRead("columns")} by column`,
    },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Layouts",
  script: {
    duration: TAPES_END + 400,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "table", label: "The table", at: 0 },
      { id: "tape", label: "The tape", at: ACT.grid },
      { id: "scan", label: "The scan", at: ACT.build },
      { id: "columns", label: "Columns", at: SECOND_ACT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["crate", "record", "reader-bot"]), context: [] },
  realNames: REAL_NAMES[2],
};
