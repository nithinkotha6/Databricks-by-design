"use client";

import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { DagBoard, type TaskType } from "../dispatch-tower";
import { TYPE_FACTS, TYPE_KEY, TYPE_ORDER, TYPES_JOB } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { aboveBoard, DAG, FramePlates, K, Scaled, ST, ticketAt } from "./scene";
import { useJobs } from "./store";

/* Step 2 · Mechanism: one task of each type on a board; click a task to see where it runs. The five tasks are illustrative. */

const T = { end: 1800, pick: 800 } as const;
const typeOf = (key: string): TaskType => TYPE_ORDER.find((t) => TYPE_KEY[t] === key) ?? "sql";
const SET_IN: Record<TaskType, string> = { notebook: "The job's compute", wheel: "The job's compute", sql: "The task: a SQL warehouse", dbt: "The task: a SQL warehouse", pipeline: "The pipeline's settings" };

function Scene() {
  const picked = useJobs((s) => s.typeKey);
  const set = useJobs((s) => s.set);
  const f = TYPE_FACTS[typeOf(picked)];
  return (
    <>
      <World>
        <Scaled>
          <DagBoard {...DAG} job={TYPES_JOB} highlight={[picked]} title="five-task-types · illustrative" />
        </Scaled>
      </World>
      <FramePlates items={[{ id: "on", at: ticketAt(ST, TYPES_JOB, picked), dx: -20, dy: aboveBoard(TYPES_JOB, picked, 22), ring: "var(--info-text)", factory: f.factory, technical: f.technical }]} />
      <Screen>
        {TYPES_JOB.tasks.map((t) => {
          const [x, y] = ticketAt(ST, TYPES_JOB, t.key);
          return (
            <rect
              key={t.key}
              role="button"
              tabIndex={0}
              aria-label={`${t.key}: ${TYPE_FACTS[typeOf(t.key)].label} task`}
              x={x - 44 * K}
              y={y - 20 * K}
              width={88 * K}
              height={40 * K}
              rx={4}
              fill="transparent"
              style={{ cursor: "pointer", outline: "none" }}
              onClick={() => set({ typeKey: t.key })}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  set({ typeKey: t.key });
                }
              }}
            />
          );
        })}
      </Screen>
    </>
  );
}

function Overlays() {
  const picked = useJobs((s) => s.typeKey);
  const set = useJobs((s) => s.set);
  const schedule = useSchedule();
  const next = () => set({ typeKey: TYPE_KEY[TYPE_ORDER[(TYPE_ORDER.indexOf(typeOf(picked)) + 1) % TYPE_ORDER.length]] });
  const showMe = () => TYPE_ORDER.forEach((t, i) => schedule(() => set({ typeKey: TYPE_KEY[t] }), i * 1500));
  return (
    <>
      <MiniOverlay label="Task type" value={`${TYPE_FACTS[typeOf(picked)].label} · ${TYPE_FACTS[typeOf(picked)].on}`} />
      <ControlsOverlay>
        <ControlButton onClick={next}>Next task type</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const picked = useJobs((s) => s.typeKey);
  const type = typeOf(picked);
  const f = TYPE_FACTS[type];
  const facts: Fact[] = [
    { id: "type", label: "Task type", value: f.label, sub: `the task ${picked}` },
    { id: "on", label: "Runs on", value: f.on, sub: "from the compute table in the docs" },
    { id: "api", label: "Jobs API field", value: f.technical[0], sub: "in the task's settings" },
    { id: "set", label: "Compute is set in", value: SET_IN[type], sub: type === "notebook" || type === "wheel" ? "lesson 10.02 compares the options" : "not on the job's compute" },
  ];
  const log = useTimedLog("s2", [
    { at: 1, line: "● Five tasks, one of each type" },
    { at: T.pick, line: `● ${f.label}: runs on ${f.on.toLowerCase()}` },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Task types",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "board", label: "The board", at: 0 },
      { id: "pick", label: "Pick a type", at: T.pick },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["dispatch-ticket", "dispatch-board", "dependency-arrow"]), context: [] },
  realNames: REAL_NAMES[2],
};
