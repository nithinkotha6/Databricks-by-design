"use client";

import { useMemo } from "react";
import { World } from "@/sim/Stage";
import { useGate, usePassed, useSim, useT } from "@/sim/context";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BOOTH_DESK, STATIONS, ZONES, bay } from "../spark-floor";
import type { StepDef } from "../types";
import { BIG_TASKS, C0, EVEN_TASKS, SLOW_TICKS, predictRace } from "./data";
import { boundaries, placeRuns, TaskField } from "./field";
import { useReached } from "./hooks";
import { PANELS, REAL_NAMES, STEP5_AFTER } from "./panels";
import { FreezeVeil, TaskPile } from "./parts";
import { useDriver, type DriverPatch } from "./store";

/* Step 5 · Predict — double the workers: is the job twice as fast? Both runs come from model.ts (schedule, makespan, utilization). */

const ST = STATIONS.bays;
/** The first run always lasts AT ms in the time-lapse; the second lasts in proportion. */
const AT = 5000;
const P = 900;
const T = { runA: P + 500, scale: P + 500 + AT + 150, runB: P + 500 + AT + 900, end: P + 500 + AT + 900 + AT + 1400 } as const;
const CORRECT = "1";
const BOOTH_TOP: [number, number, number] = [BOOTH_DESK[0], (ZONES.booth.r0 + ZONES.booth.r1) / 2, ZONES.booth.h];
const SPARE = bay(7);
const pct = (x: number) => `${Math.round(x * 100)}%`;
const s = (n: number) => `${Number(n.toFixed(1))} s`;

function useRace() {
  const tasks = useDriver((st) => st.tasks);
  const slow = useDriver((st) => st.slow);
  return useMemo(() => {
    const m = predictRace({ tasks, slow });
    const tickMs = AT / m.endA;
    const opts = { big: slow ? new Set([0]) : undefined, labels: false };
    const placed = [
      ...placeRuns(m.runsA, { t0: T.runA, tickMs, flightMs: 360 }, opts),
      ...placeRuns(m.runsB, { t0: T.runB, tickMs, flightMs: 360 }, { ...opts, keyOffset: 10_000 }),
    ];
    const endB = T.runB + m.endB * tickMs;
    const times = [...boundaries(placed), T.scale, endB].sort((a, b) => a - b);
    const drive = (v: number): DriverPatch => ({
      scaled: v >= T.scale,
      boothState: v >= P && v < T.runA ? "planning" : (v >= T.runA && v < T.runA + AT) || (v >= T.runB && v < endB) ? "scheduling" : "idle",
    });
    return { m, tasks, slow, tickMs, placed, endB, times, drive };
  }, [tasks, slow]);
}

function Scene() {
  const t = useT();
  const race = useRace();
  const { waiting } = useGate("predict");
  useReached(race.times);
  const now = t.get() + 0.5;
  const { m } = race;
  const aDone = now >= T.runA + AT - 1;
  const bDone = now >= race.endB - 1;
  const items: PlateItem[] = [
    ...(now < T.runA ? [{ id: "queue", at: BOOTH_TOP, dx: -250, dy: -34, factory: [`${race.tasks} TASKS`, `${m.slotsA} SLOTS NOW`], technical: [`${race.tasks} tasks`, `${m.slotsA} slots · ${m.wavesA} waves`] }] : []),
    ...(aDone ? [{ id: "a", at: BOOTH_TOP, dx: -250, dy: -34, factory: [`4 WORKERS · ${s(m.endA)}`], technical: [`4 workers · ${m.slotsA} slots`, `${s(m.endA)} · ${race.slow ? "slowest task" : `${m.wavesA} waves`}`] }] : []),
    ...(bDone ? [{ id: "b", at: BOOTH_TOP, dx: -230, dy: 10, factory: [`8 WORKERS · ${s(m.endB)}`, `${m.speedup.toFixed(2)}× FASTER`], technical: [`8 workers · ${m.slotsB} slots`, `${s(m.endB)} · ${m.speedup.toFixed(2)}× faster`] }] : []),
    ...(now < T.runA ? [{ id: "spare", at: [(SPARE.c0 + SPARE.c1) / 2, (SPARE.r0 + SPARE.r1) / 2, SPARE.h] as const, dx: -70, dy: 72, factory: ["4 MORE WORKSTATIONS"], technical: ["+4 workers", `+${m.slotsA} slots`] }] : []),
  ];
  return (
    <>
      <World>
        <TaskPile count={now < T.runA ? 5 : 0} />
        <TaskField placed={race.placed} cores={C0} slots={m.slotsB} lagMs={Math.min(20, (race.tickMs * 0.35) / m.slotsB)} drive={race.drive} />
        <FreezeVeil on={waiting} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const tasks = useDriver((st) => st.tasks);
  const slow = useDriver((st) => st.slow);
  const set = useDriver((st) => st.set);
  const scaled = usePassed([T.scale]) > 0;
  // Reset wipes the step's slice, so set the choices after it; a locked-in answer stays locked.
  const restart = (next: { tasks?: number; slow?: boolean }) => {
    player.reset();
    set({ tasks, slow, ...next });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Workers" value={scaled ? "8 · 64 slots" : "4 · 32 slots"} />
      <ControlsOverlay>
        {predictLocked && (
          <>
            <ControlSegmented<"400" | "384">
              label="What-if · Tasks"
              value={tasks === EVEN_TASKS ? "384" : "400"}
              onChange={(v) => restart({ tasks: v === "384" ? EVEN_TASKS : BIG_TASKS })}
              options={[
                { value: "400", label: "400" },
                { value: "384", label: "384" },
              ]}
            />
            <ControlSegmented<"off" | "on">
              label="What-if · One slow task"
              value={slow ? "on" : "off"}
              onChange={(v) => restart({ slow: v === "on" })}
              options={[
                { value: "off", label: "Off" },
                { value: "on", label: "On" },
              ]}
            />
          </>
        )}
        <ControlButton onClick={() => restart({})} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const t = useT();
  const race = useRace();
  useReached(race.times);
  const { m } = race;
  const now = t.get() + 0.5;
  const [aDone, bDone] = [now >= T.runA + AT - 1, now >= race.endB - 1];
  const p = predictOf(PANELS[5]);
  const reveal = PANELS[5].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const rounds = (w: number) => (race.slow ? `slowest task ${SLOW_TICKS} s` : `${w} rounds`);
  const facts: Fact[] = [
    { id: "a", label: "With 4 workers", value: aDone ? s(m.endA) : "—", sub: `${rounds(m.wavesA)} · ${m.slotsA} slots · ${pct(m.utilA)} busy`, live: now >= T.runA && !aDone },
    { id: "b", label: "With 8 workers", value: bDone ? s(m.endB) : "—", sub: `${rounds(m.wavesB)} · ${m.slotsB} slots · ${pct(m.utilB)} busy`, live: now >= T.runB && !bDone },
    { id: "speed", label: "Speed-up", value: bDone ? `${m.speedup.toFixed(2)}×` : "—", sub: "twice as fast would be 2.00×" },
    { id: "tasks", label: "Tasks", value: race.tasks, sub: race.slow ? `one slow task of ${SLOW_TICKS} s, the rest 1 s` : "1 s each (illustrative)" },
  ];
  const l = [
    `● ${race.tasks} tasks on 4 workers (${m.slotsA} slots)`,
    `✓ 4 workers: ${s(m.endA)}`,
    "● 4 more workers added (8 in all, 64 slots)",
    `✓ 8 workers: ${s(m.endB)} · ${m.speedup.toFixed(2)}× faster, not 2×`,
  ];
  const log = useTimedLog("s5", [
    { at: P + 1, line: l[0] },
    { at: T.runA + AT, line: l[1] },
    { at: T.scale, line: l[2] },
    { at: race.endB, line: l[3] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && (
            <p className="type-body-l text-text-primary">
              <InlineMarkdown text={STEP5_AFTER} />
            </p>
          )}
        </div>
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Race",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "four", label: "4 workers", at: T.runA },
      { id: "eight", label: "8 workers", at: T.runB },
      { id: "compare", label: "Compare", at: T.runB + AT },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["workstation", "worker-bot", "work-order-tag", "control-booth"]), context: [] },
  realNames: REAL_NAMES[5],
};
