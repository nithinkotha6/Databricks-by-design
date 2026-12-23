"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { describeQuartz, GATE_C } from "../dispatch-tower";
import { useRestart } from "./hooks";
import { arrOf, cronIn, CRON_OPTIONS, CRONS, endOf, ST, scheduled, T0, tOf, type CronId, type Zone } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { DayChart, Night } from "./scene";
import { useTrig } from "./store";

/* Step 2 · Mechanism: scheduled (cron) triggers. Three schedules and two time zones on a night where everything lands by about 2 a.m. */

const STN = ST.top;
const ARR = arrOf("early-batch");

function useSchedule2() {
  const cron = useTrig((s) => s.cron);
  const zone = useTrig((s) => s.zone);
  const expr = CRONS[cron];
  const real = cronIn(expr, zone);
  const sim = scheduled(real, ARR);
  return { cron, zone, expr, real, sim };
}

function Scene() {
  const { zone, expr, sim } = useSchedule2();
  const items: PlateItem[] = [
    { id: "clock", at: [50.9, 5, 4.7], dx: -200, dy: -6, factory: ["CLOCK TOWER"], technical: [describeQuartz(expr), zone === "utc" ? "time zone: UTC" : "time zone: America/Chicago"] },
    { id: "files", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, factory: ["FILES LAND BY ABOUT 2 A.M."], technical: ["illustrative arrivals"] },
  ];
  return (
    <>
      <World>
        <Night show={["scheduled"]} sims={{ scheduled: sim }} arr={ARR} watch="scheduled" cron={expr} />
      </World>
      <DayChart
        rows={[{ id: "scheduled", label: "Clock tower", sub: `${zone === "utc" ? "UTC: " : ""}${describeQuartz(expr)}`, sim, hi: true }]}
        arr={ARR}
      />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { cron, zone, sim } = useSchedule2();
  const restart = useRestart();
  const total = sim.usefulRuns + sim.wastedRuns;
  return (
    <>
      <MiniOverlay label="Runs · with nothing new" value={`${total} · ${sim.wastedRuns}`} />
      <ControlsOverlay>
        <ControlSegmented<CronId> label="What-if · Schedule" value={cron} onChange={(v) => restart({ cron: v })} options={CRON_OPTIONS} />
        <ControlSegmented<Zone>
          label="What-if · Time zone"
          value={zone}
          onChange={(v) => restart({ zone: v })}
          options={[
            { value: "chicago", label: "Chicago" },
            { value: "utc", label: "UTC" },
          ]}
        />
        <ShowMeLink onClick={() => restart({ zone: zone === "utc" ? "chicago" : "utc" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { zone, expr, sim } = useSchedule2();
  const total = sim.usefulRuns + sim.wastedRuns;
  const processed = ARR.filter((a, k) => a.minute + (sim.lags[k] ?? Number.POSITIVE_INFINITY) <= 480).length;
  const facts: Fact[] = [
    { id: "says", label: "The schedule says", value: describeQuartz(expr), sub: expr },
    { id: "zone", label: "Time zone", value: zone === "utc" ? "UTC" : "America/Chicago", sub: zone === "utc" ? "hours are read in UTC: 6 hours ahead of Chicago in winter, so it fires earlier in the evening" : "the hours are read in this zone" },
    { id: "runs", label: "Runs started", value: total, sub: `${sim.wastedRuns} found nothing new (modelled)` },
    { id: "fresh", label: "Files in by 8:00", value: `${processed} of ${ARR.length}`, sub: processed === ARR.length ? "the reports are fresh" : "the rest wait for a later run" },
  ];
  return <MigPanel specs={PANELS} n={2} facts={facts} times={[T0, tOf(180), tOf(200)]} />;
}

export const step2: StepDef = {
  station: STN,
  zone: "Clock tower",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "The night", at: T0 },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["clock-tower", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[2],
};
