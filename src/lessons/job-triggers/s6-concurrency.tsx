"use client";

import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { clock, ClockTower, DispatchTicket, type TicketState } from "../dispatch-tower";
import { useRestart, useSimMinute } from "./hooks";
import { CONC, concurrency, endOf, ST, T0, tOf, type LaneRun } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { LaneChart } from "./scene";
import { useTrig } from "./store";

/* Step 6 · Mechanism: concurrency limits and queued runs. Run requests every 10 minutes, each run 24 minutes (illustrative, modelled): they overlap, wait or are skipped. */

const STN = ST.top;
const SPAN = CONC.axis1 - CONC.axis0;
const CRON = "0 0/10 1 * * ?";
const at6 = (min: number): number => tOf(min, CONC.axis0);

function useLimit() {
  const max = useTrig((s) => s.max);
  const queue = useTrig((s) => s.queue);
  const runs = concurrency(max, queue);
  const started = runs.filter((r) => r.outcome !== "skipped").length;
  const skipped = runs.length - started;
  const queued = runs.filter((r) => r.outcome === "queued").length;
  const waited = Math.max(...runs.map((r) => r.queuedMin));
  const lastStart = Math.max(...runs.map((r) => r.start ?? 0));
  return { max, queue, runs, started, skipped, queued, waited, lastStart };
}

function stateOf(r: LaneRun, m: number): TicketState {
  if (r.outcome === "skipped") return "skipped";
  if (m >= (r.end ?? 0)) return "succeeded";
  return m >= (r.start ?? 0) ? "running" : "waiting";
}

function Board({ runs }: { runs: LaneRun[] }) {
  const m = useSimMinute(CONC.axis0, SPAN, 5);
  const firing = runs.some((r) => m >= r.at && m < r.at + 5);
  return (
    <g>
      <ClockTower cron={CRON} minute={m} state={firing ? "firing" : "ticking"} />
      {runs.map((r) =>
        m < r.at ? null : (
          <DispatchTicket
            key={r.i}
            c={53.6 + (r.i % 2) * 2.6}
            r={3 + Math.floor(r.i / 2) * 2.6}
            label={`run ${r.i + 1}`}
            caption={`asked ${clock(r.at)}`}
            state={stateOf(r, m)}
            hover={{ real: "Job run (a start request)", description: "A run the trigger asked for: it runs, waits in the queue or is skipped, depending on the job's max concurrent runs and queue setting" }}
          />
        ),
      )}
    </g>
  );
}

function Scene() {
  const { max, queue, runs } = useLimit();
  const items: PlateItem[] = [
    { id: "clock", at: [50.9, 5, 4.7], dx: -190, dy: -6, factory: ["A RUN EVERY 10 MIN"], technical: [CRON, "illustrative"] },
    { id: "limit", at: [53.6, 8.2, 0], dx: -170, dy: 20, factory: [`LIMIT: ${max} RUN${max > 1 ? "S" : ""} AT A TIME`], technical: [`max_concurrent_runs = ${max}`, `queue ${queue ? "on" : "off"}`] },
  ];
  return (
    <>
      <World>
        <Board runs={runs} />
      </World>
      <LaneChart runs={runs} max={max} />
      <AnchoredPlates station={STN} items={items} />
    </>
  );
}

function Overlays() {
  const { max, queue, started, skipped } = useLimit();
  const restart = useRestart();
  return (
    <>
      <MiniOverlay label="Started · skipped" value={`${started} · ${skipped}`} />
      <ControlsOverlay>
        <ControlSegmented<string>
          label="What-if · Max concurrent runs"
          value={String(max)}
          onChange={(v) => restart({ max: Number(v) as 1 | 2 | 3 })}
          options={[
            { value: "1", label: "1 (default)" },
            { value: "2", label: "2" },
            { value: "3", label: "3" },
          ]}
        />
        <ControlSegmented<"on" | "off">
          label="What-if · When the limit is full"
          value={queue ? "on" : "off"}
          onChange={(v) => restart({ queue: v === "on" })}
          options={[
            { value: "on", label: "Queue" },
            { value: "off", label: "Skip" },
          ]}
        />
        <ShowMeLink onClick={() => restart({ max: 1, queue: !queue })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { max, queue, runs, started, skipped, queued, waited, lastStart } = useLimit();
  const firstFull = runs.find((r) => r.outcome !== "ran");
  const firstQueued = runs.find((r) => r.outcome === "queued");
  const log = useTimedLog("s6", [
    { at: at6(CONC.first), line: "● A run is requested every 10 minutes" },
    { at: firstFull ? at6(firstFull.at) : undefined, line: firstFull?.outcome === "skipped" ? "▲ The limit is full and queueing is off: the request is skipped" : "▲ The limit is full: the request waits in the queue" },
    { at: firstQueued?.start != null ? at6(firstQueued.start) : undefined, line: "✓ A slot frees up: the queued run starts" },
  ]);
  const facts: Fact[] = [
    { id: "limit", label: "Max concurrent runs", value: max, sub: queue ? "queueing on" : "queueing off" },
    { id: "started", label: "Runs that start", value: `${started} of ${runs.length}`, sub: queued ? `${queued} had to wait in the queue` : "none had to wait" },
    { id: "skipped", label: "Runs skipped", value: skipped, sub: skipped ? "they never run; the data waits for the next one" : "every request ran" },
    { id: "last", label: "Last run starts", value: clock(lastStart), sub: waited ? `longest wait ${waited} min (modelled)` : "on request (modelled)" },
  ];
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: STN,
  zone: "Run limit",
  script: {
    duration: endOf(SPAN),
    speeds: [0.5, 1, 2],
    beats: [
      { id: "requests", label: "Requests start", at: T0 },
      { id: "full", label: "The limit is full", at: at6(CONC.first + CONC.every) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["clock-tower", "dispatch-ticket"]), context: [] },
  realNames: REAL_NAMES[6],
};
