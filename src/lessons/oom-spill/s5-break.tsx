"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AndonBeacon, DESK_F, DRIVER_SCENARIOS, DriverDesk, padAt, taskToDesk, usePassedEach, type DriverScenarioId } from "../repair-bay";
import { fmtIB } from "./captured";
import { DRIVER_GB, RESULTS, SCENARIO_SIZE, driverRun } from "./model";
import { Carry, Pads } from "./parts";
import { DriverCard } from "./reals";
import { PANELS, REAL_NAMES } from "./panels";
import { useOom } from "./store";
import { DESK_MID, ST_BENCH, T5 } from "./world";

/* Step 5 · Break it — driver OOM: collect(), a big broadcast, toPandas() (MODELLED with illustrative sizes and the kit's driverOutcome), next to the REAL captured errors of small reproductions. */

const OPTIONS: Array<{ value: DriverScenarioId; label: string }> = [
  { value: "collect", label: "collect()" },
  { value: "broadcast", label: "Broadcast" },
  { value: "to-pandas", label: "toPandas()" },
];
const SCENARIOS = ["collect", "broadcast", "to-pandas"] as const;
const FIX_TEXT: Record<DriverScenarioId, string> = { collect: "AGGREGATE FIRST: 5 ROWS", broadcast: "NO HINT: JOIN ON THE EXECUTORS", "to-pandas": "LIMIT OR AGGREGATE FIRST" };
const arrivals = Array.from({ length: RESULTS }, (_, i) => T5.first + i * T5.gap + 1200);

function useRun() {
  const scenario = useOom((s) => s.scenario5);
  const idx = useOom((s) => s.driverIdx);
  const fixed = useOom((s) => s.fixed5);
  return { scenario, idx, fixed, run: driverRun(scenario, DRIVER_GB[idx], fixed) };
}

function Scene() {
  const { scenario, fixed, run } = useRun();
  const passed = usePassedEach(arrivals);
  const k = passed.filter(Boolean).length;
  const last = run.failAt >= 0 ? run.failAt : RESULTS - 1;
  const at = Math.min(Math.max(k - 1, 0), last);
  const papers = k === 0 ? 0 : (run.papersAt[at] ?? 0);
  const used = k === 0 ? 0 : (run.cum[at] ?? 0);
  const failed = run.failAt >= 0 && k > run.failAt;
  const done = k >= RESULTS || failed;
  const lost = failed && run.where === "heap";
  const beacon = failed ? "crimson" : done ? "green" : "blue";
  const verdict = failed
    ? run.where === "maxResultSize"
      ? { f: ["JOB ABORTED BY THE CAP", "THE DRIVER IS FINE"], t: [`maxResultSize ${fmtIB(run.limit)} exceeded`, "the driver survives"] }
      : { f: ["DRIVER LOST", "OUT OF MEMORY"], t: ["OutOfMemoryError", `heap ${fmtIB(run.usable)} usable`] }
    : fixed
      ? { f: ["A SMALL RESULT: FINE", "THE DRIVER BARELY NOTICES"], t: ["small result", fmtIB(run.need)] }
      : { f: ["IT FITS: FOR NOW", "THE DATA KEEPS GROWING"], t: [`${fmtIB(run.need)} < ${fmtIB(run.usable)} usable`, "modelled"] };
  const items: PlateItem[] = [
    { id: "tasks", at: [padAt(3)[0], padAt(3)[1], 0.6], dx: -70, dy: 70, factory: fixed ? ["8 TASKS SEND A TINY RESULT", FIX_TEXT[scenario]] : ["8 TASKS SEND THEIR RESULTS", SCENARIO_SIZE[scenario].toUpperCase()], technical: [`${RESULTS} task results`, fixed ? "after the fix" : `${fmtIB(run.need)} to the driver · illustrative`] },
    { id: "desk", at: [DESK_MID[0], DESK_MID[1], DESK_F.h + 2.2], dx: -30, dy: -52, factory: [`THE DESK: ${run.heapGb} GB DRIVER`, `${fmtIB(run.usable)} USABLE`], technical: [`driver heap ${run.heapGb} GB`, `${fmtIB(run.usable)} usable`] },
    ...(done ? [{ id: "verdict", at: [DESK_MID[0], DESK_F.r1, 0.3], dx: -10, dy: 56, ring: failed ? "var(--danger-text)" : "var(--success-text)", factory: verdict.f, technical: verdict.t } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <DriverDesk papers={papers} crashed={lost} gauge={k > 0 ? { used, limit: run.gaugeLimit, label: run.gaugeLabel } : undefined} />
        <Pads items={Array.from({ length: RESULTS }, (_, i) => ({ k: i, state: failed && i > run.failAt ? ("idle" as const) : ("running" as const) }))} />
        <AndonBeacon c={DESK_F.c1 + 1.4} r={DESK_F.r1 + 0.6} h={0} state={beacon} label={failed ? "FAILED" : done ? "OK" : "RUNNING"} />
        {Array.from({ length: last + 1 }, (_, i) => (
          <Carry key={`${scenario}${fixed}${i}`} path={taskToDesk(i)} t0={T5.first + i * T5.gap} t1={arrivals[i]} />
        ))}
      </World>
      <AnchoredPlates station={ST_BENCH} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { scenario, idx, fixed, run } = useRun();
  const set = useOom((s) => s.set);
  // Reset wipes the step's slice, so set every choice after it.
  const restart = (patch: { scenario5?: DriverScenarioId; driverIdx?: number; fixed5?: boolean }) => {
    player.reset();
    set({ scenario5: patch.scenario5 ?? scenario, driverIdx: patch.driverIdx ?? idx, fixed5: patch.fixed5 ?? fixed });
    player.play();
  };
  const showMe = () => {
    SCENARIOS.forEach((s, i) => schedule(() => restart({ scenario5: s, driverIdx: 1, fixed5: false }), i * T5.end));
    schedule(() => restart({ scenario5: "collect", driverIdx: 1, fixed5: true }), SCENARIOS.length * T5.end);
  };
  return (
    <>
      <MiniOverlay label="Driver" value={run.ok ? (fixed ? "fine" : "fits, for now") : run.where === "maxResultSize" ? "job aborted" : "lost"} />
      <ControlsOverlay>
        <ControlSegmented<DriverScenarioId> label="What lands on the driver" value={scenario} onChange={(v) => restart({ scenario5: v })} options={OPTIONS} />
        <Slider label="Driver memory" value={idx} min={0} max={DRIVER_GB.length - 1} step={1} onChange={(v) => restart({ driverIdx: v })} format={(v) => `${DRIVER_GB[v]} GB`} />
        <ControlSegmented<"off" | "on"> label="The fix: keep data off it" value={fixed ? "on" : "off"} onChange={(v) => restart({ fixed5: v === "on" })} options={[{ value: "off", label: "Off" }, { value: "on", label: "On" }]} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { scenario, fixed, run } = useRun();
  const s = DRIVER_SCENARIOS[scenario];
  const facts: Fact[] = [
    { id: "need", label: "Lands on the driver", value: fmtIB(run.need), sub: fixed ? "after the fix · illustrative" : `${SCENARIO_SIZE[scenario]} · illustrative`, better: "lower" },
    { id: "limit", label: run.where === "maxResultSize" ? "Stopped by" : "Driver heap usable", value: run.where === "maxResultSize" ? "maxResultSize" : fmtIB(run.usable), sub: run.where === "maxResultSize" ? `${fmtIB(run.limit)}: Apache Spark's default` : `${run.heapGb} GB driver · modelled` },
    { id: "out", label: "Result", value: run.ok ? (fixed ? "Fine" : "Fits, for now") : run.where === "maxResultSize" ? "Job aborted" : "Driver lost", sub: run.ok ? "modelled" : run.where === "maxResultSize" ? "the guard works: the driver lives" : "no guard: the heap ran out", better: run.ok ? undefined : "lower" },
    { id: "code", label: "The code", value: s.title, sub: "illustrative sizes" },
  ];
  const log = useTimedLog("s5", [
    { at: T5.first, line: `● ${RESULTS} tasks start sending results to the driver` },
    { at: T5.first + 3 * T5.gap + 1200, line: "● Papers pile up on the foreman's desk" },
    { at: T5.end - 600, line: run.ok ? "✓ The driver copes" : run.where === "maxResultSize" ? "▲ The result passes maxResultSize: Spark aborts the job" : "▲ The driver's heap is full: the driver is lost" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} action={<DriverCard id={scenario} />} />;
}

export const step5: StepDef = {
  station: ST_BENCH,
  zone: "Memory bench",
  script: {
    duration: T5.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "tasks", label: "Results start", at: T5.first },
      { id: "desk", label: "Desk fills", at: T5.first + 3 * T5.gap + 1200 },
      { id: "outcome", label: "Outcome", at: T5.end - 600 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-booth", "manager-bot", "pallet", "andon-beacon"]), context: [] },
  realNames: REAL_NAMES[5],
};
