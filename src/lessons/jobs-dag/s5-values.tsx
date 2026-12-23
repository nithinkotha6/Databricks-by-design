"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Callout } from "@/sim/primitives/plates";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard } from "../dispatch-tower";
import { NIGHT, REJECTED_LABEL, runNight, type Rejected } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { startRun, useRunSec } from "./run";
import { aboveBoard, belowBoard, branchesAt, CodeLines, DAG, FramePlates, mmss, Scaled, ST, ticketAt, valueTagAt, type FramePlate } from "./scene";
import { useJobs } from "./store";

/* Step 5 · Mechanism: dq_check sets the task value rows_rejected; the if/else task reads it with {{tasks.dq_check.values.rows_rejected}}. Row counts are illustrative. */

const T = { end: 1800, send: 800 } as const;
const REJ: { value: Rejected; label: string }[] = [
  { value: "0", label: "0 rows" },
  { value: "1284", label: "1,284 rows" },
];

function useValueRun() {
  const rejected = useJobs((s) => s.rejected);
  const started = useJobs((s) => s.started);
  const t = useRunSec(4);
  const run = runNight(rejected, 4);
  const set = started && t >= run.tasks.dq_check.endSec;
  const read = started && t >= run.tasks.check_rejects.endSec;
  return { rejected, started, t, run, set, read };
}

const send = (rejected: Rejected): void => {
  useJobs.getState().set({ rejected, started: true });
  startRun(runNight(rejected, 4).endSec);
};

function Scene() {
  const { rejected, started, t, run, set, read } = useValueRun();
  const plates: FramePlate[] = [
    ...(set ? [{ id: "set", at: ticketAt(ST, NIGHT, "dq_check"), dx: -120, dy: belowBoard(NIGHT, "dq_check"), factory: ["SETS THE TASK VALUE", `rows_rejected = ${REJECTED_LABEL[rejected]}`], technical: ["taskValues.set", `key rows_rejected · ${REJECTED_LABEL[rejected]}`] }] : []),
    ...(read ? [{ id: "read", at: ticketAt(ST, NIGHT, "check_rejects"), dx: -30, dy: aboveBoard(NIGHT, "check_rejects"), ring: "var(--info-text)", factory: ["READS IT BY REFERENCE", `${REJECTED_LABEL[rejected]} > 0 IS ${run.tasks.check_rejects.branch?.toUpperCase()}`], technical: ["{{tasks.dq_check.values.rows_rejected}}", `evaluated: ${run.tasks.check_rejects.branch}`] }] : []),
  ];
  const lines = [
    "# dq_check: a notebook task",
    'dbutils.jobs.taskValues.set(key="rows_rejected", value=rejected)',
    "# check_rejects: an If/else condition task",
    "{{tasks.dq_check.values.rows_rejected}} > 0",
    read ? `# at run time: ${REJECTED_LABEL[rejected]} > 0  →  ${run.tasks.check_rejects.branch}` : "# at run time: waiting for dq_check",
  ];
  return (
    <>
      <World>
        <Scaled>
          <DagBoard
            {...DAG}
            job={NIGHT}
            at={started ? { run, t } : undefined}
            branches={started ? branchesAt(run, t) : {}}
            values={started ? valueTagAt(run, `rows_rejected = ${REJECTED_LABEL[rejected]}`, t) : []}
          />
        </Scaled>
      </World>
      <FramePlates items={plates} />
      <Screen>
        <Callout rect={[40, 575, 560, 745]}>
          <CodeLines title="TASK VALUE · SET AND READ" lines={lines} hl={read ? 4 : set ? 1 : undefined} note="The reference names the task and the key. Row counts are illustrative." />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { rejected, started, t, run } = useValueRun();
  const schedule = useSchedule();
  const showMe = () => {
    send("1284");
    schedule(() => send("0"), 5200);
  };
  return (
    <>
      <MiniOverlay label={started ? "Run clock · modelled" : "rows_rejected"} value={started ? mmss(Math.min(t, run.endSec)) : REJECTED_LABEL[rejected]} />
      <ControlsOverlay>
        <ControlSegmented<Rejected> label="dq_check sets rows_rejected" value={rejected} onChange={send} options={REJ} />
        <ControlButton onClick={() => send(rejected)}>{started ? "Send it again" : "Send the value"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { rejected, started, set, read, run } = useValueRun();
  const facts: Fact[] = [
    { id: "set", label: "Task value set", value: set ? `rows_rejected = ${REJECTED_LABEL[rejected]}` : "not yet", sub: "by dq_check, at the end of the task", live: started && !set },
    { id: "ref", label: "Reference", value: "tasks.dq_check.values.rows_rejected", sub: "task name, then the key" },
    { id: "eval", label: "Condition", value: read ? `${REJECTED_LABEL[rejected]} > 0` : "not yet", sub: read ? `evaluates to ${run.tasks.check_rejects.branch}` : "needs the value first" },
    { id: "branch", label: "Branch", value: read ? (run.tasks.check_rejects.branch === "true" ? "quarantine_review" : "silver_to_gold") : "not yet", sub: "the other one is Excluded" },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: "● dq_check will set a value for the tasks after it" },
    { at: T.send, line: started ? `● Sent: rows_rejected = ${REJECTED_LABEL[rejected]}` : "● Press Send the value" },
    ...(read ? [{ at: T.send + 1, line: `✓ The reference resolved: the condition is ${run.tasks.check_rejects.branch}` }] : []),
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Task values",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The board", at: 0 },
      { id: "send", label: "Send it", at: T.send },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["value-tag", "branch-switch", "dispatch-ticket", "dependency-arrow"]), context: [] },
  realNames: REAL_NAMES[5],
};
