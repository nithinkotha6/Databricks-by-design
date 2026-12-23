"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CompactionPress, EnvelopeSwarm, fmtBytes, fmtCount, fmtMs, LatencyMeter, METER_AT, MB, PRESS_AT } from "../tuning-shop";
import type { StepDef } from "../types";
import { SIZES, TABLE_CHOICES, tradeOf, type TableChoice } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { HEAP, YARD_PRESS } from "./shop";
import { useSmall } from "./store";

/* Step 7 · Trade-off — a dial for the file size: reads get cheaper as files grow, a MERGE rewrites more, and one OPTIMIZE pass costs compute. MODELLED: every number. */

const ST = YARD_PRESS;
const T = { end: 3200 } as const;
const MERGE_AT = [PRESS_AT[0], 9] as const;
const CHANGED = 40;

function useTrade() {
  const table = useSmall((s) => s.table);
  const size = useSmall((s) => s.size);
  const trade = tradeOf(table, size);
  // One bar scale per table, so the meter compares across file sizes.
  const maxMs = Math.max(...SIZES.map((_, i) => tradeOf(table, i).scan.totalMs));
  return { table, size, trade, maxMs };
}

function Scene() {
  const { size, trade, maxMs } = useTrade();
  const fileBytes = SIZES[size];
  const items: PlateItem[] = [
    { id: "heap", at: [HEAP.c, HEAP.r + 3.6, 0.2], dx: -50, dy: 62, factory: [`${fmtCount(trade.files)} FILES`, `${fmtBytes(fileBytes).toUpperCase()} EACH`], technical: ["Modelled table", `${fmtCount(trade.files)} files of ${fmtBytes(fileBytes)}`] },
    {
      id: "merge",
      at: [MERGE_AT[0], MERGE_AT[1], 0.4],
      dx: -40,
      dy: -40,
      factory: [`MODELLED · A MERGE OF ${CHANGED} ROWS`, `REWRITES ${fmtBytes(trade.bytesRewritten).toUpperCase()}`, `${fmtCount(trade.touchedFiles)} OF ${fmtCount(trade.files)} FILES`, `ONE OPTIMIZE PASS: ${fmtMs(trade.compactMs).toUpperCase()}`],
      technical: [`MERGE, ${CHANGED} changed rows (modelled)`, `rewrites ${fmtBytes(trade.bytesRewritten)}`, `${fmtCount(trade.touchedFiles)} of ${fmtCount(trade.files)} files`, `one OPTIMIZE pass: ${fmtMs(trade.compactMs)}`],
    },
  ];
  return (
    <>
      <World>
        <EnvelopeSwarm key={size} c={HEAP.c} r={HEAP.r} size={HEAP.size} count={trade.files} kind={fileBytes >= 32 * MB ? "crate" : "envelope"} />
        <LatencyMeter c={METER_AT[0]} r={METER_AT[1]} h={METER_AT[2]} ms={trade.scan.totalMs} parts={trade.scan} maxMs={maxMs} label="Full read" />
        <CompactionPress c={PRESS_AT[0]} r={PRESS_AT[1]} state="idle" />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { table, size, trade } = useTrade();
  const set = useSmall((s) => s.set);
  const showMe = () => {
    [0, 3, 4, 1].forEach((s, i) => schedule(() => set({ size: s }), i * 1500));
  };
  return (
    <>
      <MiniOverlay label="MERGE rewrites · modelled" value={fmtBytes(trade.bytesRewritten)} />
      <ControlsOverlay>
        <Slider label="File size" value={size} min={0} max={SIZES.length - 1} step={1} onChange={(v) => set({ size: v })} format={(v) => fmtBytes(SIZES[v])} />
        <ControlSegmented<TableChoice> label="Table size" value={table} onChange={(v) => set({ table: v })} options={TABLE_CHOICES.map((t) => ({ value: t.id, label: t.label }))} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { size, trade } = useTrade();
  const facts: Fact[] = [
    { id: "files", label: "Files in the table", value: fmtCount(trade.files), sub: `${fmtBytes(SIZES[size])} each (modelled)` },
    { id: "read", label: "Full read · modelled", value: fmtMs(trade.scan.totalMs), sub: `${Math.round(trade.scan.overheadShare * 100)}% before any data is read`, better: "lower" },
    { id: "merge", label: "MERGE rewrites · modelled", value: fmtBytes(trade.bytesRewritten), sub: `${fmtCount(trade.touchedFiles)} files for ${CHANGED} changed rows`, better: "lower" },
    { id: "opt", label: "One OPTIMIZE pass · modelled", value: fmtMs(trade.compactMs), sub: "rewrites the small files it packs", better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: PANELS[7].log[0] },
    { at: 700, line: PANELS[7].log[1] },
    { at: 1500, line: PANELS[7].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "The yard",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "dial", label: "The dial", at: 0 },
      { id: "cost", label: "The costs", at: 1500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["envelope", "crate", "control-screen", "ledger"]), context: [] },
  realNames: REAL_NAMES[7],
};
