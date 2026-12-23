"use client";

import { usePassed } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { FILTERS, PackingSlip } from "../tuning-shop";
import { MORE_COLS, REAL, realRead, runFilter, STATS_DEFAULT_COLS, TABLES, TIER_COL } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { FramePlates, labelPlate, slipRect, slipRow, SLIP_AT, ST, useRestart, Wall } from "./wall";

/* Step 6 · Break it — a filter on column 40, which has no statistics: nothing can be ruled out. The fix adds the column to the statistics (and still needs a layout that groups it). */

const T = { filter: 1400, end: 3000 } as const;
type Mode = "off" | "on";

function useRun() {
  const stats = useSkipping((s) => s.stats);
  const done = usePassed([T.filter]) > 0;
  const run = runFilter("date", "tierEq", stats ? MORE_COLS : STATS_DEFAULT_COLS);
  return { stats, done, run, kept: done ? run.keptIds : null };
}

function Scene() {
  const { stats, done, kept } = useRun();
  const f = TABLES.date[0];
  const sr = slipRect();
  const r2 = slipRow(2);
  return (
    <>
      <World>
        <Wall files={TABLES.date} kept={kept} noStats={stats ? [] : ["loyalty_tier"]} columns={["order_date", "loyalty_tier"]} focus={0} />
        <PackingSlip c={SLIP_AT[0]} r={SLIP_AT[1]} h={SLIP_AT[2]} file={f} numIndexedCols={stats ? MORE_COLS : STATS_DEFAULT_COLS} />
      </World>
      <FramePlates
        items={[
          stats
            ? { id: "col", side: "left", y: (r2[1] + r2[3]) / 2, to: [sr[0], (r2[1] + r2[3]) / 2], factory: ["A RANGE NOW,", "IN EVERY FILE"], technical: ["bronze→platinum", "in every file"], edgeX: sr[0] }
            : { id: "col", side: "left", y: (r2[1] + r2[3]) / 2, to: [sr[0], (r2[1] + r2[3]) / 2], factory: ["BLANK ROW", "NO STATISTICS"], technical: ["column 40", "no min or max"], edgeX: sr[0], ring: "var(--danger-fill)" },
          ...(done ? [labelPlate("all", 44, stats ? ["RANGES OVERLAP", "ALL FILES READ"] : ["NOTHING TO", "COMPARE"], stats ? ["every range fits", "none pruned"] : ["no statistics", "none pruned"], "var(--danger-fill)")] : []),
        ]}
      />
    </>
  );
}

function Overlays() {
  const { stats, done, run } = useRun();
  const set = useSkipping((s) => s.set);
  const restart = useRestart();
  const schedule = useSchedule();
  const pick = (m: Mode) => restart(() => set({ stats: m === "on" }));
  const showMe = () => {
    pick("off");
    schedule(() => pick("on"), 3400);
  };
  return (
    <>
      <MiniOverlay label="Files read" value={done ? `${run.filesRead} of ${run.filesTotal}` : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Mode>
          label="Statistics on column 40"
          value={stats ? "on" : "off"}
          onChange={pick}
          options={[
            { value: "off", label: "Off (default 32)" },
            { value: "on", label: "On (added)" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { stats, done, run } = useRun();
  const facts: Fact[] = [
    { id: "filter", label: "Filter", value: FILTERS.tierEq.sql.replace("WHERE ", ""), sub: `column ${TIER_COL} of 45` },
    { id: "read", label: "Files read", value: done ? run.filesRead : "—", sub: `of ${run.filesTotal}`, better: "lower" },
    { id: "real", label: "Real run: order_ts", value: `${realRead("clustered", "ts")} → ${realRead("clustered", "ts", true)}`, sub: "files read: without → with statistics" },
    { id: "cols", label: "Real run: statistics on", value: REAL.clustered.statsColumns.length, unit: "columns", sub: "delta.dataSkippingNumIndexedCols = 3" },
  ];
  const l = PANELS[6].log;
  const log = useTimedLog("s6", [
    { at: 1, line: l[0] },
    { at: 700, line: stats ? "● Column 40 now has statistics" : l[1] },
    { at: T.filter, line: stats ? l[3] : l[2] },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "File wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ask", label: "Filter arrives", at: 0 },
      { id: "read", label: "Files read", at: T.filter },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[6],
};
