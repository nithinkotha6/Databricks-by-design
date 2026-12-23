"use client";

import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { bayAt } from "../campus-blueprint";
import { Flow, evenRuns } from "./flow";
import { fmtUsd, lambdaReport, type ReportView } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_BAY } from "./world";

/* Step 2 · Mechanism: Lambda. A batch layer recomputes everything up to midnight on a schedule, a speed layer holds today's events, a serving layer merges the two answers. */

const ST = ST_BAY.lambda;
const T = { end: 9000 } as const;

function useLambda() {
  const hour = useBsp((s) => s.hour);
  const view = useBsp((s) => s.view2);
  return { hour, view, report: lambdaReport(hour, view) };
}

const VIEW_NAME: Record<ReportView, string> = { merged: "both layers merged", batch: "the batch layer only", speed: "the speed layer only" };

function Scene() {
  const { hour, report } = useLambda();
  const items: PlateItem[] = [
    { id: "batch", at: bayAt("lambda", 3.4, 4.2, 0.3), dx: -176, dy: 8, factory: ["BATCH LAYER", "ALL HISTORY, ON A SCHEDULE"], technical: ["Batch layer", "scheduled recompute of the whole dataset"] },
    { id: "speed", at: bayAt("lambda", 3.4, 8.6, 0.3), dx: -176, dy: 8, factory: ["SPEED LAYER", "TODAY'S EVENTS ONLY"], technical: ["Speed layer", "stream over the events since the last batch run"] },
    { id: "merge", at: bayAt("lambda", 10, 3.6, 0.8), dx: 14, dy: -40, factory: ["MERGE STATION", `HOUR ${hour}: BATCH + TODAY`], technical: ["Serving layer", "batch view + real-time view"] },
  ];
  return (
    <>
      <World>
        <Flow pattern="lambda" lane="batch" runs={[{ n: 1, t0: 500, t1: 8200, rows: 6, scale: 1.1 }]} />
        <Flow pattern="lambda" lane="speed" runs={evenRuns(5, 600, 1600, 2600, 2)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <ReportBar report={report} />
      </Screen>
    </>
  );
}

/** What the dashboard reads against the whole truth, as a bar under the bay. */
function ReportBar({ report }: { report: ReturnType<typeof lambdaReport> }) {
  const x = 52;
  const y = 530;
  const w = 610;
  const inner = w - 28;
  return (
    <g role="img" aria-label={`The report shows ${fmtUsd(report.shown)} of ${fmtUsd(report.whole)}.`}>
      <rect x={x} y={y} width={w} height={118} rx={8} fill="var(--mat-paper-top)" stroke="var(--mat-paper-edge)" strokeWidth={1} />
      <text x={x + 14} y={y + 22} className="font-mono" fontSize={10} fontWeight={700} fill="#1B3139">
        ILLUSTRATIVE · REVENUE ON THE DASHBOARD
      </text>
      <text x={x + 14} y={y + 34} className="font-mono" fontSize={8.5} fill="#5A6F77">
        the past week plus today so far
      </text>
      <rect x={x + 14} y={y + 44} width={inner} height={20} rx={3} fill="var(--mat-paper-base)" opacity={0.6} />
      <rect x={x + 14} y={y + 44} width={(inner * report.batch) / report.whole} height={20} rx={3} fill="var(--mat-machine-base)" opacity={0.75} />
      <rect x={x + 14 + (inner * report.batch) / report.whole} y={y + 44} width={(inner * report.speed) / report.whole} height={20} rx={3} fill="var(--info-fill)" opacity={0.75} />
      <text x={x + 14} y={y + 82} className="font-mono" fontSize={8.5} fill="#5A6F77">
        {`batch store ${fmtUsd(report.batch)} (to the last nightly run) + speed store ${fmtUsd(report.speed)} (today)`}
      </text>
      <text x={x + 14} y={y + 102} className="font-mono" fontSize={9.5} fontWeight={800} fill="#1B3139">
        {`The report shows ${fmtUsd(report.shown)}: ${Math.round(report.share * 100)}% of the whole ${fmtUsd(report.whole)}`}
      </text>
    </g>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { hour, view } = useLambda();
  const set = useBsp((s) => s.set);
  const showMe = () => {
    schedule(() => set({ hour: 6, view2: "merged" }), 0);
    schedule(() => set({ view2: "batch" }), 1800);
    schedule(() => set({ view2: "speed" }), 3600);
    schedule(() => set({ hour: 18, view2: "merged" }), 5400);
  };
  const { report } = useLambda();
  return (
    <>
      <MiniOverlay label="Report shows · illustrative" value={fmtUsd(report.shown)} />
      <ControlsOverlay>
        <Slider label="Hour of day" value={hour} min={1} max={24} step={1} onChange={(v) => set({ hour: v })} format={(v) => `${v}:00`} />
        <ControlSegmented<ReportView>
          label="Report reads"
          value={view}
          onChange={(v) => set({ view2: v })}
          options={[
            { value: "merged", label: "Merged" },
            { value: "batch", label: "Batch" },
            { value: "speed", label: "Speed" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { hour, view, report } = useLambda();
  const facts: Fact[] = [
    { id: "batch", label: "Batch store · illustrative", value: fmtUsd(report.batch), sub: "correct, but only up to midnight" },
    { id: "speed", label: "Speed store · illustrative", value: fmtUsd(report.speed), sub: `today, ${hour} hour${hour === 1 ? "" : "s"} so far` },
    { id: "shown", label: "Report shows", value: fmtUsd(report.shown), sub: VIEW_NAME[view] },
    { id: "share", label: "Share of the whole", value: `${Math.round(report.share * 100)}%`, sub: `of ${fmtUsd(report.whole)}` },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● The same events enter two lines" },
    { at: 2500, line: "● The speed layer answers within minutes" },
    { at: 6500, line: `✓ The serving layer merges batch + speed: ${VIEW_NAME[view]}` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Lambda",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "split", label: "Two lines", at: 0 },
      { id: "speed", label: "Speed layer", at: 1600 },
      { id: "merge", label: "Merge", at: 6500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "batch-tray", "report-screen"]), context: [] },
  realNames: REAL_NAMES[2],
};
