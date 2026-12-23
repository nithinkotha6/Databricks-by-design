"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtSec, RunStrip, RunTimeline, SHAPE_NOTE, TIMELINE_COLUMNS } from "../dispatch-tower";
import { HISTORY, NIGHT, RUN_JSON, THIS_RUN, TIMELINE_ROWS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePlayheadSec } from "./run";
import { FramePlates, Scaled, ST_RAISED } from "./scene";
import { useJobs, type BoardView } from "./store";

/* Step 7 · Inspect: the runs matrix and the timeline of one run, and in the drawer the shape of the Jobs API run object and of the system.lakeflow task rows (placeholders). */

const START = 600;
const MS = 2.2;
const T = { start: START, end: START + Math.ceil(THIS_RUN.endSec * MS) + 1400, inspect: START + Math.ceil(THIS_RUN.endSec * MS) + 700 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const SHOW: { value: BoardView; label: string }[] = [
  { value: "timeline", label: "Timeline" },
  { value: "matrix", label: "Matrix" },
];
const RETRIED = THIS_RUN.tasks.bronze_to_silver.attempts.length;
/** Where the timeline and the strip hang at the raised station (world points; the strip sits well south of the timeline's foot). */
const LINE_AT = [19, 10.5, 0.9] as const;
const STRIP_AT_RAISED = [19, 17.5, 0.9] as const;

function Scene() {
  const show = useJobs((s) => s.show);
  const t = usePlayheadSec(START, MS, 10);
  const matrix = show === "matrix";
  return (
    <>
      <World>
        {matrix ? (
          <Scaled at={LINE_AT}>
            <RunTimeline job={NIGHT} mode="matrix" history={HISTORY} width={560} c={LINE_AT[0]} r={LINE_AT[1]} h={LINE_AT[2]} title="runs matrix" />
          </Scaled>
        ) : (
          <>
            <Scaled at={LINE_AT}>
              <RunTimeline job={NIGHT} mode="gantt" run={THIS_RUN} t={t} width={620} c={LINE_AT[0]} r={LINE_AT[1]} h={LINE_AT[2]} title="run timeline · modelled" />
            </Scaled>
            <Scaled at={STRIP_AT_RAISED}>
              <RunStrip job={NIGHT} run={THIS_RUN} t={t} width={620} c={STRIP_AT_RAISED[0]} r={STRIP_AT_RAISED[1]} h={STRIP_AT_RAISED[2]} />
            </Scaled>
          </>
        )}
      </World>
      <FramePlates
        items={[
          matrix
            ? { id: "m", at: [330, 330], dx: 0, dy: 60, factory: ["ONE COLUMN PER RUN", "ONE ROW PER TASK · ILLUSTRATIVE"], technical: ["runs matrix", "result state of every task run"] }
            : { id: "g", at: [330, 370], dx: 0, dy: 60, factory: ["A FAILED ATTEMPT, THEN ITS RETRY", "AMBER LINE: THE WAIT"], technical: ["bronze_to_silver: 2 attempts", "retry after the minimum interval"] },
        ]}
      />
    </>
  );
}

function Overlays() {
  const show = useJobs((s) => s.show);
  const set = useJobs((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    set({ show: "timeline" });
    schedule(() => set({ show: "matrix" }), 2400);
  };
  return (
    <>
      <MiniOverlay label={show === "matrix" ? "Matrix · illustrative" : "Attempts · modelled"} value={show === "matrix" ? `${HISTORY.length} nights` : `${Object.values(THIS_RUN.tasks).reduce((n, x) => n + x.attempts.length, 0)} attempts`} />
      <ControlsOverlay>
        <ControlSegmented<BoardView> label="Show" value={show} onChange={(v) => set({ show: v })} options={SHOW} />
        <ControlButton onClick={open}>Open the run details</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="RUN DETAILS"
        tabs={[
          {
            id: "object",
            label: "Run object · docs",
            content: (
              <div className="flex flex-col gap-3">
                <p className="type-body-s text-text-secondary">
                  Jobs API run object (<span className="font-mono">GET /api/2.2/jobs/runs/get</span>): {SHAPE_NOTE}. Trimmed to the fields this lesson shows; the docs mark <span className="font-mono">state</span> as deprecated in favour of <span className="font-mono">status</span>.
                </p>
                <pre className="overflow-x-auto rounded-2 border border-border-subtle bg-surface-sunk p-3 type-mono-xs text-text-primary">{RUN_JSON}</pre>
              </div>
            ),
          },
          {
            id: "rows",
            label: "Task rows · docs",
            content: (
              <div className="flex flex-col gap-3">
                <p className="type-body-s text-text-secondary">
                  Rows in <span className="font-mono">system.lakeflow.job_task_run_timeline</span>: {SHAPE_NOTE}. All columns: <span className="font-mono">{TIMELINE_COLUMNS.join(", ")}</span>.
                </p>
                <table className="w-full type-mono-xs text-text-primary">
                  <thead className="text-left text-text-secondary">
                    <tr>
                      <th className="py-1 pr-3">task_key</th>
                      <th className="py-1 pr-3">period_start_time</th>
                      <th className="py-1 pr-3">period_end_time</th>
                      <th className="py-1 pr-3">result_state</th>
                      <th className="py-1">termination_code</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TIMELINE_ROWS.map((r) => (
                      <tr key={r.task_key} className="border-t border-border-subtle align-top">
                        <td className="py-1 pr-3">{r.task_key}</td>
                        <td className="py-1 pr-3">{r.period_start_time}</td>
                        <td className="py-1 pr-3">{r.period_end_time}</td>
                        <td className="py-1 pr-3">{r.result_state ?? "null"}</td>
                        <td className="py-1">{r.termination_code ?? "null"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

function Panel() {
  const show = useJobs((s) => s.show);
  const t = usePlayheadSec(START, MS, 10);
  const facts: Fact[] = [
    { id: "time", label: "Run time · modelled", value: fmtSec(THIS_RUN.endSec), sub: "including one retry", live: t < THIS_RUN.endSec },
    { id: "attempts", label: "bronze_to_silver", value: `${RETRIED} attempts`, sub: "one failed, the retry succeeded" },
    { id: "tasks", label: "Tasks in the run", value: THIS_RUN.order.length, sub: show === "matrix" ? "a row each in the matrix" : "a segment each in the strip" },
    { id: "nights", label: "Nights in the matrix", value: HISTORY.length, sub: "illustrative history" },
  ];
  const log = useTimedLog("s7", [
    { at: START, line: "● The run's tasks start and finish on one clock" },
    { at: T.inspect - 300, line: "● bronze_to_silver failed once and was retried" },
    { at: T.inspect, line: "✓ Run object and task rows in the drawer: placeholders from the docs" },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the run details" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST_RAISED,
  zone: "Run history",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "run", label: "The run", at: START },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["run-timeline", "run-strip", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[7],
};
