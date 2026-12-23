"use client";

import { usePassed, useSweptView } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { COLUMNS, CSV_BYTES, columnBytes, crateBytes, fmtMB, type Variant } from "../ledger-room/artifacts";
import { ParquetCrate, PQ_BOX } from "./bench";
import { COL, CSV_MB, CSV_TIMES } from "./data";
import { useSchedule } from "../ledger-room/hooks";
import { CrateLens, frameAt, PauseAmbient, useLens } from "./lens";
import { PANELS, REAL_NAMES } from "./panels";
import { useParquet } from "./store";
import { STAGES, StoredAs } from "./stored";
import { LENS, STATIONS } from "./world";

/* Step 4 · Mechanism — encoding and compression: one column, stored three ways, at its real size. */

const ST = STATIONS.bench;
const T = { plain: 0, dictionary: 1800, zstd: 3600, end: 4400 } as const;

/** The stage on show: the learner's pick, or the script's (plain, then dictionary + RLE, then + ZSTD). */
function useStage(): Variant {
  const pick = useParquet((s) => s.stage);
  const passed = usePassed([T.dictionary, T.zstd]);
  return pick ?? (passed === 0 ? "plain" : passed === 1 ? "dictionary" : "zstd");
}

const stageName = (v: Variant, technical: boolean) => STAGES.find((s) => s.variant === v)![technical ? "technical" : "factory"];

function Scene() {
  const stage = useStage();
  const column = useParquet((s) => s.column);
  const set = useParquet((s) => s.set);
  const lens = useLens(true);
  const technical = useSweptView(LENS.cx) === "technical";
  const target = frameAt(ST, (PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h);
  const size = fmtMB(crateBytes(stage));
  const items: PlateItem[] = [
    { id: "pq", at: [(PQ_BOX.c0 + PQ_BOX.c1) / 2, (PQ_BOX.r0 + PQ_BOX.r1) / 2, PQ_BOX.h], dx: -50, dy: -34, factory: [size], technical: ["Parquet file", `${stageName(stage, true)} · ${size}`] },
  ];
  return (
    <>
      <World>
        <PauseAmbient on={lens.open}>
          <ParquetCrate onOpen={lens.show} />
        </PauseAmbient>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CrateLens open={lens.open} onClose={lens.close} target={target} label="Inside the crate: one column stored as plain values, as a dictionary with runs, and compressed">
          <StoredAs column={column} stage={stage} technical={technical} onColumn={(c) => set({ column: c })} onStage={(v) => set({ stage: v })} />
        </CrateLens>
      </Screen>
    </>
  );
}

function Overlays() {
  const stage = useStage();
  const set = useParquet((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    set({ column: COL.region, stage: "plain", lensForced: true });
    schedule(() => set({ stage: "dictionary" }), 1700);
    schedule(() => set({ stage: "zstd" }), 3400);
  };
  return (
    <>
      <MiniOverlay label="Whole crate" value={fmtMB(crateBytes(stage))} />
      <ControlsOverlay>
        <ControlSegmented<Variant>
          label="What-if · Stored as"
          value={stage}
          onChange={(v) => set({ stage: v })}
          options={[
            { value: "plain", label: "Plain" },
            { value: "dictionary", label: "Dictionary + RLE" },
            { value: "zstd", label: "+ ZSTD" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const stage = useStage();
  const column = useParquet((s) => s.column);
  const whole = crateBytes(stage);
  const facts: Fact[] = [
    { id: "column", label: `This column · ${COLUMNS[column]}`, value: `${fmtMB(columnBytes("plain", column))} → ${fmtMB(columnBytes("dictionary", column))} → ${fmtMB(columnBytes("zstd", column))}`, sub: "plain → dictionary → ZSTD" },
    { id: "whole", label: "Whole crate", value: Number((whole / 1e6).toFixed(1)), unit: "MB", sub: stageName(stage, false).toLowerCase(), better: "lower" },
    { id: "csv", label: "The same rows as CSV", value: Number((CSV_BYTES / 1e6).toFixed(1)), unit: "MB", sub: CSV_MB },
    { id: "smaller", label: "Smaller than CSV", value: `${(CSV_BYTES / whole).toFixed(1)}×`, sub: stage === "zstd" ? `${CSV_TIMES} for the file` : "for this stage", better: "higher" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog("s4", [
    { at: T.plain, line: l[0] },
    { at: T.dictionary, line: l[1] },
    { at: T.zstd, line: l[2] },
    { at: T.end - 300, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Crate",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plain", label: "Plain", at: T.plain },
      { id: "dictionary", label: "Dictionary + RLE", at: T.dictionary },
      { id: "zstd", label: "+ ZSTD", at: T.zstd },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["column-compartment", "crate"]), context: [] },
  realNames: REAL_NAMES[4],
};
