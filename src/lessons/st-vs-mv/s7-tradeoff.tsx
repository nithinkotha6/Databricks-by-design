"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Mover, usePassedEach, type CaseState } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, NoteCard, RIGHT, TradeCard } from "./cards";
import { EVERY_MIN, fmtDur, fmtEvery, fmtHours, fmtRows, MODEL, tradeOf, type MvKind, type Out } from "./data";
import { Live, OrderSlip } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, ST, slipPath } from "./world";

/* Step 7 · Trade-off — a dial for how often the table updates, and the kind of table: latency, compute and what happens to old rows. MODELLED: invented constants. */

const T = { send: 400, gap: 300, dur: 1100, refresh1: 1900, refresh2: 3200, end: 4600 } as const;

function useTrade() {
  const every = useSt((s) => s.every);
  const out = useSt((s) => s.out);
  const mvKind = useSt((s) => s.mvKind);
  return { every, out, mvKind, trade: tradeOf(every, out, mvKind) };
}

function Scene() {
  const { every, out, mvKind, trade } = useTrade();
  const [r0, r1] = usePassedEach([T.refresh1, T.refresh2]);
  const n = out === "st" || mvKind === "incremental" ? 2 : 6;
  const caseState: CaseState = out === "mv" && r0 && !r1 ? "refreshing" : "fresh";
  const lane = out === "st" ? 0 : 1;
  const items: PlateItem[] =
    out === "st"
      ? [{ id: "st", at: AT.stBay, dx: -210, dy: -52, factory: ["STREAMING TABLE", "CHEAP PER UPDATE, NEVER LOOKS BACK"], technical: ["Streaming table", `reads ${fmtRows(trade.rows)} new rows per update (modelled)`] }]
      : [{ id: "mv", at: AT.mvBay, dx: 30, dy: 62, factory: mvKind === "incremental" ? ["INCREMENTAL VIEW", "COST NEAR THE SIZE OF THE CHANGES"] : ["FULL RECOMPUTE", "THE WHOLE TABLE EVERY TIME"], technical: [mvKind === "incremental" ? "Incremental refresh" : "Full recompute", `${fmtRows(trade.rows)} rows per update (modelled)`] }];
  return (
    <>
      <World>
        <Live hopper={out === "st" ? "filling" : "idle"} caseState={caseState} badge={mvKind}>
          {Array.from({ length: n }, (_, i) => (
            <Mover key={`${out}-${mvKind}-${i}`} path={slipPath(lane)} t0={T.send + i * T.gap} t1={T.send + i * T.gap + T.dur} showAfter={false}>
              <OrderSlip id={1000 + i + 1} />
            </Mover>
          ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <TradeCard x={LEFT.x} w={LEFT.w} trade={trade} out={out} mvKind={mvKind} every={EVERY_MIN[every]} />
        <NoteCard
          x={RIGHT.x}
          w={RIGHT.w}
          title="WHAT IS MODELLED"
          lines={[
            `${MODEL.arrivalsPerMin} new orders a minute (invented)`,
            `${fmtRows(MODEL.tableRows)} rows in the table (invented)`,
            `${fmtRows(MODEL.correctedPerDay)} rows a day whose customer is corrected (invented)`,
            `${MODEL.fixedSec} s of fixed work per update, ${MODEL.perRowSec} s per row (invented)`,
            "Documented, not modelled: a streaming table does not recompute a join when a dimension changes; a materialized view does.",
          ]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { every, out, mvKind, trade } = useTrade();
  const set = useSt((s) => s.set);
  // A change of kind restarts the step; the dial only recomputes the numbers.
  const apply = (patch: { every?: number; out?: Out; mvKind?: MvKind }) => {
    const cur = useSt.getState();
    const next = { every: cur.every, out: cur.out, mvKind: cur.mvKind, ...patch };
    if (next.out !== cur.out || next.mvKind !== cur.mvKind) {
      player.reset();
      set(next);
      player.play();
    } else set(next);
  };
  const showMe = () => {
    [0, 3, 5].forEach((e, i) => schedule(() => apply({ every: e }), i * 1600));
    schedule(() => apply({ out: "st", every: 3 }), 5200);
  };
  return (
    <>
      <MiniOverlay label="Average wait · modelled" value={fmtDur(trade.avgWaitSec)} />
      <ControlsOverlay>
        <Slider label="Update every" value={every} min={0} max={EVERY_MIN.length - 1} step={1} onChange={(v) => apply({ every: v })} format={(v) => fmtEvery(EVERY_MIN[v])} />
        <ControlSegmented<Out> label="Table kind" value={out} onChange={(v) => apply({ out: v })} options={[{ value: "st", label: "Streaming" }, { value: "mv", label: "Mat. view" }]} />
        <ControlSegmented<MvKind> label="View refresh" value={mvKind} onChange={(v) => apply({ mvKind: v })} options={[{ value: "incremental", label: "Incremental" }, { value: "full", label: "Full" }]} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { every, out, mvKind, trade } = useTrade();
  const facts: Fact[] = [
    { id: "every", label: "Updates", value: `every ${fmtEvery(EVERY_MIN[every])}`, sub: trade.everySec > EVERY_MIN[every] * 60 ? "the update takes longer than the interval, so it runs back to back" : "kept to the interval" },
    { id: "wait", label: "Average wait · modelled", value: fmtDur(trade.avgWaitSec), sub: `one update takes ${fmtDur(trade.updateSec)}`, better: "lower" },
    { id: "hours", label: "Compute a day · modelled", value: fmtHours(trade.computeHours), sub: `${fmtRows(trade.rows)} rows per update`, better: "lower" },
    { id: "fix", label: "A corrected region reaches old rows", value: out === "st" ? "Never" : `Within ${fmtDur(trade.everySec)}`, sub: out === "st" ? "unless you run a full refresh" : mvKind === "full" ? "at the next refresh (full recompute)" : "at the next refresh (incremental)" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: `● ${out === "st" ? "Streaming table" : mvKind === "full" ? "Materialized view, full recompute" : "Materialized view, incremental"} · every ${fmtEvery(EVERY_MIN[every])} (modelled)` },
    { at: T.send + 900, line: `● One update reads ${fmtRows(trade.rows)} rows and takes ${fmtDur(trade.updateSec)}` },
    { at: T.refresh2, line: `✓ Compute ${fmtHours(trade.computeHours)} a day · average wait ${fmtDur(trade.avgWaitSec)} (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "dial", label: "The dial", at: 0 },
      { id: "update", label: "Update", at: T.send },
      { id: "cost", label: "Cost", at: T.refresh2 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["intake-hopper", "display-case", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[7],
};
