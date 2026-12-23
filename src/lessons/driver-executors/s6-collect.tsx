"use client";

import { useMemo } from "react";
import { World, Screen } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { project } from "@/sim/iso";
import { useSim, useT } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, Mover, ResultTray, STATIONS, ZONES, slotOf, slotTop } from "../spark-floor";
import type { StepDef } from "../types";
import { ASKS, C0, COLLECT_T0, HEAP_BYTES, LIMIT_BYTES, SLOTS0, fmtInt, limitError, mib, collectRun, type Ask, type Limit } from "./data";
import { boundaries, placeRuns, TaskField } from "./field";
import { countReached, useReached } from "./hooks";
import { PANELS, REAL_NAMES } from "./panels";
import { CutAt, QueryToken, TaskPile, TrayStack } from "./parts";
import { useDriver, type DriverPatch } from "./store";
import { BOOTH_TO_TERMINAL, STACK_AT, TERMINAL_TO_BOOTH, TERMINAL_TOP, TRAY_H } from "./world";

/* Step 6 · Break it — collect() drags everything back to the driver: the booth fills with results until Spark stops the job or the driver runs out of memory. */

const ST = STATIONS.bays;
const T = { send: 100, arrive: 900, end: 6400 } as const;
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];
const ASK_TEXT: Record<Ask, { plain: string; code: string }> = {
  collect: { plain: `Give me all ${fmtInt(ASKS.collect.rows)} rows.`, code: "rows = df.collect()" },
  limit: { plain: `Give me ${fmtInt(ASKS.limit.rows)} rows.`, code: "rows = df.limit(1000).collect()" },
  count: { plain: "How many rows are there?", code: "n = df.count()" },
};

function useRun() {
  const ask = useDriver((s) => s.ask);
  const limit = useDriver((s) => s.limit);
  return useMemo(() => {
    const run = collectRun(ask, limit, SLOTS0);
    const placed = placeRuns(run.runs, { t0: COLLECT_T0, tickMs: run.a.tickMs, flightMs: 300 }, { labels: ask !== "count" });
    const stopAt = run.failure?.at;
    const arrive = run.arrivals.map((x) => x.arrive);
    const answer = run.failure ? null : { from: run.finish + 200, to: run.finish + 1200 };
    const times = [...boundaries(placed, stopAt), ...arrive, run.finish, ...(answer ? [answer.to] : [])].sort((a, b) => a - b);
    const drive = (v: number): DriverPatch => ({
      boothState: v < T.arrive ? "idle" : v < COLLECT_T0 ? "planning" : run.failure && v >= run.failure.at ? (run.failure.kind === "oom" ? "failed" : "overloaded") : v < run.finish ? "scheduling" : "idle",
    });
    const trays = ask === "count" ? [] : run.arrivals;
    const limitTrays = ask === "collect" && limit === "1gb" ? LIMIT_BYTES / run.a.perTask : null;
    const ceilingTrays = ask === "collect" ? HEAP_BYTES / run.a.perTask : null;
    return { run, ask, limit, placed, stopAt, arrive, answer, times, drive, trays, limitTrays, ceilingTrays };
  }, [ask, limit]);
}

/** What the playhead has reached: results received, bytes held, and the outcome so far. */
function useOutcome() {
  const t = useT();
  const r = useRun();
  useReached(r.times);
  const now = t.get() + 0.5;
  const received = countReached(r.arrive, now);
  const bytes = received * r.run.a.perTask;
  const failed = r.run.failure !== null && now >= r.run.failure.at;
  const answered = r.answer !== null && now >= r.answer.to;
  return { ...r, now, received, bytes, failed, answered, started: now >= COLLECT_T0 };
}

type Failed = ReturnType<typeof collectRun>["failure"];
const answerText = (ask: Ask) => (ask === "count" ? `✓ ${fmtInt(ASKS.collect.rows)}` : `✓ ${fmtInt(ASKS[ask].rows)} rows`);

/** The notebook's question and its outcome, in plain words (Factory View). */
function AskPlain({ ask, failure, answered }: { ask: Ask; failure: Failed; answered: boolean }) {
  const status = failure ? (failure.kind === "limit" ? "✕ Job aborted: the results passed the driver's limit" : "✕ The driver ran out of memory") : answered ? answerText(ask) : "…";
  return (
    <div className="h-full rounded-3 border border-[var(--mat-paper-edge)] bg-[#F9F5ED] p-3 shadow-e2 dark:bg-[#E9E1D1]">
      <p className="type-overline text-[#5A6F77]">The question</p>
      <p className="mt-1 type-body text-[#1B3139]">{ASK_TEXT[ask].plain}</p>
      <p className="mt-2 type-body-s font-semibold" style={{ color: failure ? "#B3261E" : "#1B3139" }}>
        {status}
      </p>
    </div>
  );
}

/** The same cell as code, with the exception Spark raises (Technical View). */
function AskCode({ ask, failure, answered }: { ask: Ask; failure: Failed; answered: boolean }) {
  const detail = failure ? (failure.kind === "limit" ? `org.apache.spark.SparkException: Job aborted due to stage failure: ${limitError(failure)}` : "java.lang.OutOfMemoryError") : answered ? answerText(ask) : "waiting for the cluster";
  return (
    <div className="h-full overflow-hidden rounded-3 bg-code-bg p-3 shadow-e2">
      <p className="type-overline text-code-comment">Notebook cell</p>
      <pre className="mt-1.5 type-mono-xs whitespace-pre text-code-fg">{ASK_TEXT[ask].code}</pre>
      <p className="mt-1.5 type-mono-xs break-words whitespace-pre-wrap text-code-comment">{detail}</p>
    </div>
  );
}

function Scene() {
  const o = useOutcome();
  const { run } = o;
  const f = run.failure;
  const term = project(ST, TERMINAL_TOP[0], TERMINAL_TOP[1], TERMINAL_TOP[2]);
  const stackN = o.ask === "count" ? (o.now >= run.finish ? 1 : 0) : o.received;
  const items: PlateItem[] = [
    { id: "term", at: TERMINAL_TOP, dx: 26, dy: 46, factory: ["NOTEBOOK"], technical: ["Notebook", "asks for rows"] },
    ...(o.limitTrays !== null ? [{ id: "limit", at: [STACK_AT[0], STACK_AT[1] + 0.4, o.limitTrays * TRAY_H] as const, dx: 30, dy: 16, factory: ["RESULT LIMIT"], technical: ["maxResultSize", "1 GB (default)"] }] : []),
    ...(o.ceilingTrays !== null ? [{ id: "mem", at: [STACK_AT[0], STACK_AT[1] + 0.4, o.ceilingTrays * TRAY_H] as const, dx: 30, dy: 16, factory: ["MEMORY FULL"], technical: ["Driver memory", "8 GB (example)"] }] : []),
    ...(o.failed && f ? [{ id: "fail", at: BOOTH_TOP, dx: -60, dy: -46, ring: "var(--danger-text)", factory: [f.kind === "limit" ? "JOB ABORTED" : "DRIVER OUT OF MEMORY"], technical: f.kind === "limit" ? ["SparkException", "results > maxResultSize"] : ["OutOfMemoryError", "the driver stopped"] }] : []),
  ];
  return (
    <>
      <World>
        <Mover path={TERMINAL_TO_BOOTH} t0={T.send} t1={T.arrive} showAfter={false}>
          <QueryToken />
        </Mover>
        <TaskPile count={o.started ? 0 : 5} />
        <TaskField placed={o.placed} cores={C0} slots={SLOTS0} lagMs={15} stopAt={o.stopAt} drive={o.drive} />
        {o.trays.map((x, k) => {
          const { bay, core } = slotOf(x.slot, C0);
          return (
            <CutAt key={k} at={f?.at ?? Infinity}>
              <Mover path={[slotTop(bay, core, 0.3), [STACK_AT[0], STACK_AT[1], k * TRAY_H + 0.35]]} t0={x.leave} t1={x.arrive} arc={26} showAfter={false}>
                <ResultTray c={0} r={0} hover={false} />
              </Mover>
            </CutAt>
          );
        })}
        <TrayStack n={stackN} limitTrays={o.limitTrays} ceilingTrays={o.ceilingTrays} failed={o.failed} />
        {o.answer && (
          <Mover path={BOOTH_TO_TERMINAL} t0={o.answer.from} t1={o.answer.to}>
            <ResultTray c={0} r={0} />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout views="factory" rect={[48, 168, 340, 266]} leader={{ from: [340, 216], to: [term[0], term[1] - 4] }}>
          <AskPlain ask={o.ask} failure={o.failed ? f : null} answered={o.answered} />
        </Callout>
        <Callout views="technical" rect={[48, 168, 340, 330]} leader={{ from: [340, 216], to: [term[0], term[1] - 4] }}>
          <AskCode ask={o.ask} failure={o.failed ? f : null} answered={o.answered} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const o = useOutcome();
  const set = useDriver((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (next: { ask?: Ask; limit?: Limit }) => {
    player.reset();
    set({ ask: o.ask, limit: o.limit, ...next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Held by the driver" value={mib(o.bytes)} />
      <ControlsOverlay>
        <ControlSegmented<Ask>
          label="Ask for"
          value={o.ask}
          onChange={(v) => restart({ ask: v })}
          options={[
            { value: "collect", label: "collect()" },
            { value: "limit", label: "limit(1000)" },
            { value: "count", label: "count()" },
          ]}
        />
        <ControlSegmented<Limit>
          label="Result limit"
          value={o.limit}
          onChange={(v) => restart({ limit: v })}
          options={[
            { value: "1gb", label: "1 GB" },
            { value: "none", label: "No limit" },
          ]}
        />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={() => restart({ ask: "collect", limit: "1gb" })} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const o = useOutcome();
  const { run } = o;
  const f = run.failure;
  const a = run.a;
  const outcome = o.failed && f ? (f.kind === "limit" ? "Job aborted" : "Out of memory") : o.answered ? "Answer returned" : "—";
  const facts: Fact[] = [
    { id: "rows", label: "Rows asked for", value: fmtInt(a.rows), sub: o.ask === "collect" ? "400 tasks × 2.5 million rows (illustrative)" : o.ask === "limit" ? "the scan can stop early" : "one number comes back" },
    { id: "held", label: "Held by the driver", value: mib(o.bytes), sub: o.ask === "collect" ? "about 125 bytes a row (illustrative)" : "almost nothing", live: o.started && !o.failed && !o.answered, better: "lower" },
    { id: "limit", label: "Result limit", value: o.limit === "1gb" ? mib(LIMIT_BYTES) : "None", sub: o.limit === "1gb" ? "spark.driver.maxResultSize, Apache Spark default" : "the driver's own memory is the only limit" },
    { id: "outcome", label: "Outcome", value: outcome, sub: f && o.failed ? `after ${f.results} results` : undefined, better: "none" },
  ];
  const first = run.arrivals[0]?.arrive;
  const log = useTimedLog("s6", [
    { at: COLLECT_T0, line: `● Driver deals ${fmtInt(a.tasks)} ${a.tasks === 1 ? "task" : "tasks"} to the cores` },
    { at: first, line: "● Results arrive at the driver" },
    { at: f?.at, line: f ? (f.kind === "limit" ? `✕ Job aborted due to stage failure: ${limitError(f)}` : "✕ Driver out of memory: java.lang.OutOfMemoryError") : "" },
    { at: o.answer?.to, line: o.ask === "count" ? `✓ Answer: ${fmtInt(ASKS.collect.rows)} rows counted, a tiny result` : `✓ Answer: ${fmtInt(a.rows)} rows returned` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Collect",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: 0 },
      { id: "deal", label: "Deal", at: COLLECT_T0 },
      { id: "results", label: "Results", at: 2200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["order-terminal", "control-booth", "result-tray", "work-order-tag"]), context: [] },
  realNames: REAL_NAMES[6],
};
