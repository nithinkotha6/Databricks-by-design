"use client";

import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard, DispatchTicket, fmtSec, RunStrip, STRIP_AT, statusAt, ticketOf } from "../dispatch-tower";
import { GRAPH_RUN, NIGHT, NOTEBOOK_RUN, ONE_NOTEBOOK, SERIAL_SEC } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { usePlayheadSec } from "./run";
import { aboveBoard, DAG, FramePlates, mmss, Scaled, ST, ticketAt } from "./scene";
import { useJobs, type NotebookView } from "./store";

/* Step 1 · Setup: the same night as one long notebook (one ticket, one status) and as a task graph (a ticket per task). Run times are MODELLED. */

const START = 700;
const MS = 2.2;
const T = { start: START, end: START + Math.ceil(SERIAL_SEC * MS) + 900 } as const;
const OPTIONS: { value: NotebookView; label: string }[] = [
  { value: "notebook", label: "One notebook" },
  { value: "graph", label: "Task graph" },
];

function useNight() {
  const view = useJobs((s) => s.view);
  const t = usePlayheadSec(START, MS, 10);
  const run = view === "graph" ? GRAPH_RUN : NOTEBOOK_RUN;
  const job = view === "graph" ? NIGHT : ONE_NOTEBOOK;
  return { view, t, run, job, done: t >= run.endSec };
}

function Scene() {
  const { view, t, run, job } = useNight();
  const state = ticketOf(statusAt(run, "nightly_etl" in run.tasks ? "nightly_etl" : run.order[0], t));
  const plate =
    view === "graph"
      ? { id: "graph", at: ticketAt(ST, NIGHT, "dq_check"), dx: 20, dy: aboveBoard(NIGHT, "dq_check"), factory: ["NINE TASKS, ONE GRAPH", "EACH WITH ITS OWN STATUS"], technical: ["9 tasks · 1 job", "the dependencies form a DAG"] }
      : { id: "nb", at: ticketAt(ST, NIGHT, "dq_check"), dx: 20, dy: aboveBoard(NIGHT, "dq_check") - 24, factory: ["ONE NOTEBOOK, ONE TICKET", "ONE STATUS FOR THE WHOLE NIGHT"], technical: ["1 notebook task", "one status, one retry unit"] };
  return (
    <>
      <World>
        {view === "graph" ? (
          <Scaled>
            <DagBoard {...DAG} job={NIGHT} at={{ run, t }} title="contoso-nightly" />
          </Scaled>
        ) : (
          <DispatchTicket c={19} r={8} h={2.2} label="nightly_etl" type="notebook" state={state} scale={3} caption="every step, in cells" />
        )}
        <Scaled at={STRIP_AT}>
          <RunStrip job={job} run={run} t={t} width={view === "graph" ? 600 : 200} />
        </Scaled>
      </World>
      <FramePlates items={[plate]} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { view, t, run } = useNight();
  const set = useJobs((s) => s.set);
  const pick = (next: NotebookView) => {
    player.reset();
    set({ view: next });
    player.play();
  };
  const showMe = () => {
    pick("notebook");
    schedule(() => pick("graph"), Math.ceil(SERIAL_SEC * MS) + 1800);
  };
  return (
    <>
      <MiniOverlay label="Run clock · modelled" value={mmss(Math.min(t, run.endSec))} />
      <ControlsOverlay>
        <ControlSegmented<NotebookView> label="The same night as" value={view} onChange={pick} options={OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { view, run, done } = useNight();
  const graph = view === "graph";
  const facts: Fact[] = [
    { id: "time", label: "Run time · modelled", value: fmtSec(run.endSec), sub: graph ? "two branches ran side by side" : "every step, one after another", better: "lower" },
    { id: "status", label: "Statuses to watch", value: graph ? 9 : 1, sub: graph ? "one per task" : "one for the whole notebook" },
    { id: "parallel", label: "Side by side", value: graph ? "Yes" : "No", sub: graph ? "ingest_landing and extract_api" : "cells run top to bottom" },
    { id: "fail", label: "If a late step fails", value: graph ? "The failed task" : "The whole notebook", sub: graph ? "has its own status and retries" : "has one status and one retry unit", live: !done },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● One night's work, two ways to run it" },
    { at: T.start, line: graph ? "● Nine tasks start as soon as what they wait for is done" : "● One notebook starts at the top and runs every step in turn" },
    { at: T.end - 400, line: graph ? "✓ Same work, a status for every task" : "✓ One status at the very end" },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "The night",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The board", at: 0 },
      { id: "run", label: "The run", at: T.start },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "dispatch-board", "run-strip", "dependency-arrow"]), context: [] },
  realNames: REAL_NAMES[1],
};
