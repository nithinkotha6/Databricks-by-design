"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { PackingSlip } from "../tuning-shop";
import { fmtBytes, fmtCount, PREDICT_FILE, STATS_DEFAULT_COLS, TABLES, TIER_COL, WIDE_COLS } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { FramePlates, labelPlate, slipRect, slipRow, SLIP_AT, ST, Wall } from "./wall";

/* Step 2 · Mechanism — stats in the log: the label is one file's min, max and null count; column 40 has none. */

const T = { end: 2600 } as const;

function Scene() {
  const i = useSkipping((s) => s.file);
  const f = TABLES.date[i];
  const sr = slipRect();
  const [, , sx1] = sr;
  const r0 = slipRow(0);
  const r2 = slipRow(2);
  return (
    <>
      <World>
        <Wall files={TABLES.date} kept={null} focus={i} counter={`${TABLES.date.length} files · file ${i + 1} picked`} />
        <PackingSlip c={SLIP_AT[0]} r={SLIP_AT[1]} h={SLIP_AT[2]} file={f} numIndexedCols={STATS_DEFAULT_COLS} />
      </World>
      <FramePlates
        items={[
          labelPlate("label", i, ["THIS LABEL", "IS ITS SLIP"], ["add action", "stats in the log"], "var(--info-fill)"),
          { id: "slip", side: "right", y: (r0[1] + r0[3]) / 2, to: [sx1, (r0[1] + r0[3]) / 2], factory: ["PACKING SLIP", "MIN · MAX · NULLS"], technical: ["min, max, nulls", "from the log"], edgeX: sx1 },
          { id: "blank", side: "left", y: (r2[1] + r2[3]) / 2, to: [sr[0], (r2[1] + r2[3]) / 2], factory: ["COLUMN 40", "NO STATISTICS"], technical: ["column 40", "not covered"], edgeX: sr[0] },
        ]}
      />
    </>
  );
}

function Overlays() {
  const i = useSkipping((s) => s.file);
  const set = useSkipping((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => [0, 50, PREDICT_FILE.id, 99].forEach((id, k) => schedule(() => set({ file: id }), 300 + k * 1100));
  return (
    <>
      <MiniOverlay label="File" value={TABLES.date[i].name} />
      <ControlsOverlay>
        <Slider label="File on the wall" value={i} min={0} max={TABLES.date.length - 1} step={1} onChange={(v) => set({ file: v })} format={(v) => `file ${v + 1}`} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const i = useSkipping((s) => s.file);
  const f = TABLES.date[i];
  const facts: Fact[] = [
    { id: "records", label: "numRecords", value: fmtCount(f.rows), sub: `${fmtBytes(f.bytes)} on disk (illustrative)` },
    { id: "date", label: "order_date (column 3)", value: `${f.order_date.min.slice(5)} → ${f.order_date.max.slice(5)}`, sub: "min → max" },
    { id: "cust", label: "customer_id (column 2)", value: `${fmtCount(f.customer_id.min)} → ${fmtCount(f.customer_id.max)}`, sub: `${fmtCount(f.nulls.customer_id)} nulls` },
    { id: "tier", label: `loyalty_tier (column ${TIER_COL})`, value: "no statistics", sub: `table has ${WIDE_COLS} columns; the first ${STATS_DEFAULT_COLS} are covered` },
  ];
  const l = PANELS[2].log;
  const log = useTimedLog("s2", [
    { at: 1, line: l[0] },
    { at: 800, line: l[1] },
    { at: 1600, line: l[2] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "File wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "wall", label: "The wall", at: 0 },
      { id: "slip", label: "One slip", at: 800 },
      { id: "blank", label: "Column 40", at: 1600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[2],
};
