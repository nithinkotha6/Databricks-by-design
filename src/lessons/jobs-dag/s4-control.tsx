"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard, FanOutRack, fmtSec, REGIONS } from "../dispatch-tower";
import { nightJob, NIGHT, REJECTED_LABEL, runNight, type Rejected } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { startRun, useRunSec } from "./run";
import { aboveBoard, belowBoard, DAG, FramePlates, mmss, Scaled, ST, ticketAt, valueTagAt, branchesAt, type FramePlate } from "./scene";
import { useJobs } from "./store";

/* Step 4 · Mechanism: an if/else task routes on rows_rejected and a for each fans out over the regions; change the value or the concurrency and run again. Durations are MODELLED. */

const T = { end: 1800, run: 800 } as const;
const REJ: { value: Rejected; label: string }[] = [
  { value: "0", label: "0 rows" },
  { value: "1284", label: "1,284 rows" },
];
const CONC: { value: "1" | "4"; label: string }[] = [
  { value: "1", label: "1 at a time" },
  { value: "4", label: "4 at a time" },
];

function useNightRun() {
  const rejected = useJobs((s) => s.rejected);
  const conc = useJobs((s) => s.conc);
  const started = useJobs((s) => s.started);
  const t = useRunSec(4);
  const run = runNight(rejected, Number(conc));
  return { rejected, conc, started, t, run };
}

const go = (rejected: Rejected, conc: "1" | "4"): void => {
  useJobs.getState().set({ rejected, conc, started: true });
  startRun(runNight(rejected, Number(conc)).endSec);
};

function Scene() {
  const { rejected, conc, started, t, run } = useNightRun();
  const gold = run.tasks.silver_to_gold;
  const taken = started ? branchesAt(run, t).check_rejects : undefined;
  const fan = started && taken === "false" && conc === "4" ? Math.min(1, Math.max(0, (t - gold.startSec) / 60)) : 0;
  const plates: FramePlate[] = [
    ...(taken
      ? [{ id: "cond", at: ticketAt(ST, NIGHT, "check_rejects"), dx: -40, dy: aboveBoard(NIGHT, "check_rejects"), ring: "var(--info-text)", factory: [`CONDITION IS ${taken.toUpperCase()}`, "THE OTHER BRANCH IS EXCLUDED"], technical: [`outcome ${taken}`, "the other branch: Excluded"] }]
      : []),
    ...(started && taken === "false"
      ? [{ id: "each", at: ticketAt(ST, NIGHT, "silver_to_gold"), dx: -150, dy: belowBoard(NIGHT, "silver_to_gold"), factory: ["FOR EACH REGION", `${conc} AT A TIME`], technical: [`${REGIONS.length} inputs`, `concurrency ${conc}`] }]
      : []),
  ];
  return (
    <>
      <World>
        <Scaled>
          <DagBoard
            {...DAG}
            job={nightJob(Number(conc))}
            at={started ? { run, t } : undefined}
            branches={started ? branchesAt(run, t) : {}}
            values={started ? valueTagAt(run, `rows_rejected = ${REJECTED_LABEL[rejected]}`, t) : []}
          />
        </Scaled>
        <FanOutRack c={19} r={17} h={0} copies={REGIONS.length} fan={fan} inputs={REGIONS} label="silver_to_gold" type="sql" scale={2.2} />
      </World>
      <FramePlates items={plates} />
    </>
  );
}

function Overlays() {
  const { rejected, conc, started, t, run } = useNightRun();
  const schedule = useSchedule();
  const showMe = () => {
    go("1284", "4");
    schedule(() => go("0", "1"), 5200);
    schedule(() => go("0", "4"), 13000);
  };
  return (
    <>
      <MiniOverlay label={started ? "Run clock · modelled" : "rows_rejected"} value={started ? mmss(Math.min(t, run.endSec)) : REJECTED_LABEL[rejected]} />
      <ControlsOverlay>
        <ControlSegmented<Rejected> label="dq_check sets rows_rejected" value={rejected} onChange={(v) => go(v, conc)} options={REJ} />
        <ControlSegmented<"1" | "4"> label="For each concurrency" value={conc} onChange={(v) => go(rejected, v)} options={CONC} />
        <ControlButton onClick={() => go(rejected, conc)}>{started ? "Run it again" : "Run the job"}</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { rejected, conc, started, t, run } = useNightRun();
  const chk = run.tasks.check_rejects;
  const gold = run.tasks.silver_to_gold;
  const seen = started && t >= chk.endSec;
  const finished = started && t >= run.endSec;
  const facts: Fact[] = [
    { id: "branch", label: "Branch taken", value: seen ? (chk.branch ?? "") : "not yet", sub: seen ? (chk.branch === "true" ? "quarantine_review runs" : "silver_to_gold runs") : "after dq_check sets the value" },
    { id: "excluded", label: "Marked Excluded", value: seen ? (chk.branch === "true" ? "silver_to_gold" : "quarantine_review") : "not yet", sub: "the branch not taken" },
    { id: "each", label: "For each · modelled", value: seen && chk.branch === "false" ? fmtSec(gold.endSec - gold.startSec) : "not run", sub: `${REGIONS.length} regions, ${conc} at a time (illustrative)`, better: "lower" },
    { id: "run", label: "Run · modelled", value: finished ? mmss(run.endSec) : started ? "Running" : "Not started", sub: `rows_rejected = ${REJECTED_LABEL[rejected]}`, live: started && !finished },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● dq_check sets rows_rejected, check_rejects reads it" },
    { at: T.run, line: started ? `● Run started with rows_rejected = ${REJECTED_LABEL[rejected]}` : "● Press Run the job" },
    ...(seen ? [{ at: T.run + 1, line: `● The condition is ${chk.branch}: the other branch is Excluded` }] : []),
    ...(finished ? [{ at: T.run + 2, line: chk.branch === "false" ? `✓ For each finished: ${REGIONS.length} regions, ${conc} at a time` : "✓ Rejects sent for review; the gold refresh was held back" }] : []),
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Branching",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The board", at: 0 },
      { id: "run", label: "Run it", at: T.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["branch-switch", "fan-out-rack", "dispatch-ticket", "dependency-arrow"]), context: [] },
  realNames: REAL_NAMES[4],
};
