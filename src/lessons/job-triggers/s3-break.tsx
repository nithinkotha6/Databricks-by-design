"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { GATE_C } from "../dispatch-tower";
import { useRestart, useSimMinute } from "./hooks";
import { arrOf, CRONS, endOf, ST, scheduled, T0, tOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { DayChart, Night, RunChip } from "./scene";
import { useTrig } from "./store";

/* Step 3 · Break it: the upstream is late, so the 3 a.m. schedule runs on stale data (a green run that processed nothing new). */

const STN = ST.top;

function useNight() {
  const late = useTrig((s) => s.late);
  const arr = arrOf(late ? "late-upstream" : "early-batch");
  const sim = scheduled(CRONS.daily, arr);
  const first = sim.runs[0];
  const waiting = arr.filter((a, k) => a.minute + (sim.lags[k] ?? Number.POSITIVE_INFINITY) > 480).length;
  return { late, arr, sim, first, waiting };
}

function Report({ stale }: { stale: boolean }) {
  const m = useSimMinute();
  if (m < 480) return null;
  return <RunChip at={[50.9, 9.6, 0]} text={stale ? "REPORTS · YESTERDAY'S DATA" : "REPORTS · FRESH"} tone={stale ? "danger" : "success"} />;
}

function Scene() {
  const { late, arr, sim } = useNight();
  const items: PlateItem[] = [
    { id: "clock", at: [50.9, 5, 4.7], dx: -190, dy: -6, factory: ["03:00: THE SCHEDULE FIRES"], technical: ["0 0 3 * * ?", "it does not look at the data"] },
    { id: "files", at: [GATE_C, 6, 2.7], dx: 24, dy: -38, factory: [late ? "UPSTREAM IS LATE" : "UPSTREAM ON TIME"], technical: [late ? "files land after 4 a.m." : "files land by about 2 a.m."] },
  ];
  return (
    <>
      <World>
        <Night show={["scheduled"]} sims={{ scheduled: sim }} arr={arr} watch="scheduled" cron={CRONS.daily} />
        <Report stale={sim.meetsDeadline === false} />
      </World>
      <DayChart rows={[{ id: "scheduled", label: "Clock tower", sub: "03:00 daily", sim, hi: true }]} arr={arr} />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { late, first } = useNight();
  const restart = useRestart();
  return (
    <>
      <MiniOverlay label="03:00 run" value={first.files > 0 ? `${first.files} files, fresh` : "nothing new"} />
      <ControlsOverlay>
        <ControlSegmented<"on" | "late">
          label="What-if · Upstream"
          value={late ? "late" : "on"}
          onChange={(v) => restart({ late: v === "late" })}
          options={[
            { value: "on", label: "On time" },
            { value: "late", label: "Late" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run the night again</ControlButton>
        <ShowMeLink onClick={() => restart({ late: !late })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { late, arr, sim, first, waiting } = useNight();
  const stale = !sim.meetsDeadline;
  const log = useTimedLog("s3", [
    { at: tOf(180), line: "● 03:00: the schedule fires" },
    { at: tOf(180) + 100, line: first.files > 0 ? `✓ The run processes ${first.files} new files` : "▲ The run finds no new files, and finishes green" },
    { at: late ? tOf(250) : undefined, line: "● 04:10 onward: files land after the run" },
    { at: tOf(480), line: stale ? "▲ Reports at 8:00 show yesterday's data" : "✓ Reports at 8:00 are fresh" },
  ]);
  const facts: Fact[] = [
    { id: "status", label: "Run status at 03:00", value: "Succeeded", sub: first.files > 0 ? `${first.files} new files processed` : "a green run with nothing new in it" },
    { id: "alert", label: "Alerts fired", value: "None", sub: "nothing failed, so nothing rings" },
    { id: "waiting", label: "Files not in by 8:00", value: `${waiting} of ${arr.length}`, sub: waiting ? "they wait for the next night's run" : "every file made it" },
    { id: "reports", label: "Reports at 8:00", value: stale ? "Stale" : "Fresh", sub: stale ? "they show yesterday's data" : "built on tonight's files" },
  ];
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: STN,
  zone: "Stale data",
  script: {
    duration: endOf(),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "night", label: "The night", at: T0 },
      { id: "fire", label: "03:00", at: tOf(180) },
      { id: "reports", label: "Reports at 8:00", at: tOf(480) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["clock-tower", "landing-lot"]), context: [] },
  realNames: REAL_NAMES[3],
};
