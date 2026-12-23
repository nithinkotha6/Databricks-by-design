"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { DIFF_F } from "../change-desk";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { CostCard } from "./cards";
import { costAt, DIFF, fmtBig, fmtRate, fmtRatio, LEAD, RATES, SNAPT, snapEnd, STREAM } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { LogRun, logEnd, SnapshotRun } from "./run";
import { useCdc, type Method } from "./store";
import { ST } from "./world";

/* Step 6 · Trade-off — snapshot diffing against log-based CDC on the belt, and a MODELLED meter of the bytes each reads, on the real size of contoso.silver.orders. */

const END = Math.max(snapEnd(DIFF.length), logEnd(STREAM.length)) + 400;
const DIFF_AT: [number, number, number] = [(DIFF_F.c0 + DIFF_F.c1) / 2, (DIFF_F.r0 + DIFF_F.r1) / 2, 1.5];

function Scene() {
  const method = useCdc((s) => s.method);
  const rate = useCdc((s) => s.rate);
  const cost = costAt(rate);
  const items: PlateItem[] =
    method === "diff"
      ? [{ id: "diff", at: DIFF_AT, dx: 40, dy: -60, factory: ["TWO FULL BINDERS READ", "EVERY NIGHT"], technical: ["Snapshot diff", "reads N-1 and N in full"] }]
      : [{ id: "log", at: [2.2, 6, 1.7], dx: 20, dy: -70, factory: ["ONLY THE CHANGES RIDE", "NO BINDER, NO DIFF"], technical: ["Log-based CDC", "reads the change records"] }];
  return (
    <>
      <World>{method === "diff" ? <SnapshotRun key="diff" prior slips={DIFF} /> : <LogRun key="log" slips={STREAM} />}</World>
      <AnchoredPlates station={ST.snap} items={items} />
      <Screen>
        <CostCard rate={RATES[rate]} cost={cost} method={method} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const method = useCdc((s) => s.method);
  const rate = useCdc((s) => s.rate);
  const set = useCdc((s) => s.set);
  const cost = costAt(rate);
  const swap = (m: Method) => {
    const keep = useCdc.getState().rate;
    player.reset();
    set({ method: m, rate: keep });
    player.play();
  };
  const showMe = () => RATES.forEach((_, i) => schedule(() => useCdc.getState().set({ rate: i }), i * 1500));
  return (
    <>
      <MiniOverlay label="Read per night · modelled" value={fmtBig(method === "diff" ? cost.snapshotReadBytes : cost.logReadBytes)} />
      <ControlsOverlay>
        <Slider label="Rows that change" value={rate} min={0} max={RATES.length - 1} step={1} onChange={(v) => set({ rate: v })} format={(v) => fmtRate(RATES[v])} />
        <ControlSegmented<Method>
          label="On the belt"
          value={method}
          onChange={swap}
          options={[
            { value: "diff", label: "Snapshot diff" },
            { value: "log", label: "Log-based" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const rate = useCdc((s) => s.rate);
  const method = useCdc((s) => s.method);
  const cost = costAt(rate);
  const facts: Fact[] = [
    { id: "rows", label: "Rows that change · assumed", value: cost.changedRows.toLocaleString("en-US"), sub: `${fmtRate(RATES[rate])} of ${cost.rowsInSnapshot.toLocaleString("en-US")} rows (real table size)` },
    { id: "snap", label: "Snapshot diff reads · modelled", value: fmtBig(cost.snapshotReadBytes), sub: "N-1 and N in full", better: "lower" },
    { id: "log", label: "Log-based reads · modelled", value: fmtBig(cost.logReadBytes), sub: "only the change records", better: "lower" },
    { id: "ratio", label: "Snapshot diff costs · modelled", value: fmtRatio(cost.ratio), sub: cost.ratio >= 1 ? "the bytes of log-based CDC" : "less than log-based CDC at this rate" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● ${method === "diff" ? "The cart brings snapshot N; the diff machine compares it with N-1" : "The source sends its change slips straight onto the belt"}` },
    { at: SNAPT.printed, line: `● At ${fmtRate(RATES[rate])} of rows changing: snapshot diff reads ${fmtBig(cost.snapshotReadBytes)}, log-based ${fmtBig(cost.logReadBytes)} (modelled)` },
    { at: LEAD + 7000, line: "✓ Modelled: a bigger table costs the diff more; more changes cost the log more" },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST.snap,
  zone: "Trade-off",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "dial", label: "The dial", at: 0 },
      { id: "run", label: "Run", at: LEAD },
      { id: "cost", label: "Cost", at: SNAPT.printed },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["diff-machine", "snapshot-binder", "change-slip", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[6],
};
