"use client";

import { World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import { useT } from "@/sim/context";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, BlueprintRoll, Mover, ResultTray, ZONES, schedule } from "../spark-floor";
import type { StepDef } from "../types";
import { C0, E0, SLOTS0 } from "./data";
import { boundaries, placeRuns, TaskField } from "./field";
import { useReached } from "./hooks";
import { PANELS, REAL_NAMES } from "./panels";
import { HallOutline, QueryToken, TaskPile } from "./parts";
import type { DriverPatch } from "./store";
import { BOOTH_TO_TERMINAL, hallOf, ROLL_AT, TERMINAL_TOP, TERMINAL_TO_BOOTH } from "./world";

/* Step 2 · Mechanism — the driver plans, schedules, and tracks; the notebook is a Spark Connect client outside the cluster. */

/** Step 2 frames the booth, the terminal, and all four workstations. */
const ST: Station = { fc: 16.5, fr: 8, s: 0.98, cx: 487, cy: 438 };
const TICK = 1100;
const T = { send: 300, arrive: 1300, planned: 1800, schedule: 2300, deal: 2800, answer: 5400, home: 6400, end: 7000 } as const;
/** Task times differ a little (1 to 2 ticks), so the driver's tally climbs one task at a time. */
const TICKS = Array.from({ length: SLOTS0 }, (_, i) => 1 + ((i * 5) % 9) / 8);
const PLACED = placeRuns(schedule(TICKS, SLOTS0), { t0: T.deal, tickMs: TICK });
const TIMES = [...boundaries(PLACED), T.arrive, T.planned, T.schedule, T.answer].sort((a, b) => a - b);
const LAST = Math.max(...PLACED.map((p) => p.e));
const TRACK = T.deal + 400;
const HALL = hallOf(E0);
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];

const drive = (v: number): DriverPatch => ({ boothState: v >= T.arrive && v < T.schedule ? "planning" : v >= T.schedule && v < TRACK ? "scheduling" : "idle" });

type Phase = "ask" | "plans" | "schedules" | "tracks" | "tracked" | "answer";
const phaseAt = (v: number): Phase => (v >= T.answer ? "answer" : v >= LAST ? "tracked" : v >= TRACK ? "tracks" : v >= T.schedule ? "schedules" : v >= T.arrive ? "plans" : "ask");
const doneAt = (v: number) => PLACED.filter((p) => p.e <= v).length;

/** The playhead's phase and the driver's tally, re-rendering only when either changes. */
function useRun() {
  const t = useT();
  useReached(TIMES);
  const now = t.get() + 0.5;
  return { now, phase: phaseAt(now), done: doneAt(now) };
}

function Scene() {
  const { now, phase, done } = useRun();
  const booth = (factory: string[], technical: string[]): PlateItem[] => [{ id: "ph", at: BOOTH_TOP, dx: -230, dy: -34, factory, technical }];
  const items: PlateItem[] = [
    { id: "term", at: TERMINAL_TOP, dx: 18, dy: -26, factory: ["NOTEBOOK"], technical: ["Notebook", "Spark Connect client"] },
    { id: "hall", at: [HALL.c0, HALL.r0, 0], dx: 14, dy: -8, factory: ["CLUSTER"], technical: ["Cluster", `1 driver + ${E0} workers`] },
    ...(phase === "plans"
      ? booth(["DRIVER PLANS"], ["Driver · plans", "query → tasks"])
      : phase === "schedules"
        ? booth(["DRIVER SCHEDULES"], ["Driver · schedules", `${SLOTS0} tasks → ${SLOTS0} free cores`])
        : phase === "tracks" || phase === "tracked"
          ? booth(["DRIVER TRACKS", `${done} OF ${SLOTS0} DONE`], ["Driver · tracks", `${done} of ${SLOTS0} tasks done`])
          : phase === "answer"
            ? booth(["DRIVER ANSWERS"], ["Driver · returns", "the result"])
            : []),
  ];
  return (
    <>
      <World>
        <HallOutline f={HALL} />
        <Mover path={TERMINAL_TO_BOOTH} t0={T.send} t1={T.arrive} showAfter={false}>
          <QueryToken />
        </Mover>
        {now >= T.arrive && <BlueprintRoll c={ROLL_AT[0]} r={ROLL_AT[1]} h={ROLL_AT[2]} state={now >= T.planned ? "released" : "rolled"} job={1} />}
        <TaskPile count={now >= T.schedule && now < T.deal ? 5 : 0} />
        <TaskField placed={PLACED} cores={C0} slots={SLOTS0} lagMs={22} drive={drive} />
        <Mover path={BOOTH_TO_TERMINAL} t0={T.answer} t1={T.home}>
          <ResultTray c={0} r={0} />
        </Mover>
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { done } = useRun();
  return <MiniOverlay label="Tasks tracked" value={`${done} of ${SLOTS0}`} />;
}

function Panel() {
  const { now, done } = useRun();
  const dealt = now >= T.deal;
  const facts: Fact[] = [
    { id: "jobs", label: "The driver's jobs", value: "Plan · schedule · track", sub: "the workers only run tasks" },
    { id: "dealt", label: "Tasks handed out", value: dealt ? SLOTS0 : 0, sub: `to ${SLOTS0} free cores`, live: now >= T.schedule && !dealt },
    { id: "tracked", label: "Tasks tracked", value: `${done} of ${SLOTS0}`, live: now >= TRACK && done < SLOTS0 },
    { id: "client", label: "Your notebook", value: "Outside the cluster", sub: "a Spark Connect client" },
  ];
  const l = PANELS[2].log;
  const log = useTimedLog("s2", [
    { at: T.send, line: l[0] },
    { at: T.arrive, line: l[1] },
    { at: T.schedule, line: l[2] },
    { at: T.deal + 400, line: l[3] },
    { at: T.answer, line: l[4] },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Booth",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ask", label: "Ask", at: 0 },
      { id: "plan", label: "Plan", at: T.arrive },
      { id: "schedule", label: "Schedule", at: T.schedule },
      { id: "track", label: "Track", at: TRACK },
      { id: "answer", label: "Answer", at: T.answer },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["order-terminal", "control-booth", "blueprint-roll", "work-order-tag", "result-tray"]), context: [] },
  realNames: REAL_NAMES[2],
};
