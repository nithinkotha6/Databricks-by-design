"use client";

import { useState } from "react";
import { motion, useMotionValueEvent } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim, useT } from "@/sim/context";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Stack } from "@/sim/primitives/objects";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredCount, AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, silhouette, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { BAY_H, PAD_SCALE, Pallet, QUEUE_MAX, slotOf, slotTop, STATIONS, TB, ZONES } from "../spark-floor";
import { bigPlan, CORES_PER_WORKER, fmtInt, fmtSize, palletSize, SIZE_CHOICES_MB, WORKER_CHOICES, type BigPlan } from "./data";
import { PANELS, REAL_NAMES, STEP4_AFTER } from "./panels";
import { QueueLine } from "./parts";
import { usePartitions } from "./store";

/* Step 4 · Predict — 1 TB on 64 cores: how many tasks, how many waves? The run is a time-lapse of the waves. */

const ST = STATIONS.floor;
/** The story starts after the Predict gate, so the learner answers before anything moves. */
const P = 900;
const T = { go: P + 400, run: 6000, end: P + 400 + 6000 + 700 } as const;
const CORRECT = "2";
const TABLE_STACK = { c0: 1.3, c1: 6.5, r0: 8.2, r1: 14.6, h: 3.4 } as const;

function usePlan(): BigPlan {
  const sizeMB = usePartitions((s) => s.sizeMB);
  const workers = usePartitions((s) => s.workers);
  return bigPlan(sizeMB, workers);
}

/** Whether the time-lapse has started or finished; re-renders only when either flips. */
function usePhase(): { started: boolean; finished: boolean } {
  const t = useT();
  const calc = (v: number) => ({ started: v >= T.go, finished: v >= T.go + T.run });
  const [, rerender] = useState("");
  useMotionValueEvent(t, "change", (v) => {
    const s = calc(v);
    rerender(`${s.started}/${s.finished}`);
  });
  return calc(t.get());
}

/** The wave on show, 1 to W while it runs. */
function useWave(plan: BigPlan): number {
  const t = useT();
  const calc = (v: number) => Math.min(plan.waves, Math.floor(Math.min(1, Math.max(0, (v - T.go) / T.run)) * plan.waves) + 1);
  const [, rerender] = useState(0);
  useMotionValueEvent(t, "change", (v) => rerender(calc(v)));
  return calc(t.get());
}

/** The cluster's plate: its slots before the run, the wave counter during it. */
function SlotsPlate({ plan }: { plan: BigPlan }) {
  const { started, finished } = usePhase();
  const wave = useWave(plan);
  const items: PlateItem[] = [
    {
      id: "slots",
      at: [19.4, 4.4, 1.4],
      dx: -50,
      dy: -34,
      ring: finished ? "var(--success-text)" : undefined,
      factory: [started ? `WAVE ${wave} OF ${plan.waves}` : `${plan.cores} SLOTS`],
      technical: [started ? `wave ${wave} of ${plan.waves}` : `${plan.workers} workers × ${CORES_PER_WORKER} cores`, `${plan.cores} task slots`],
    },
  ];
  return <AnchoredPlates station={ST} items={items} />;
}

function Scene() {
  const plan = usePlan();
  const { waiting } = useGate("predict");
  const { started, finished } = usePhase();
  const veil = silhouette(ST, ZONES.bays, 10);
  const size = palletSize(plan.split);
  const items: PlateItem[] = [{ id: "table", at: [3.9, 8.2, 3.4], dx: -60, dy: -30, factory: ["THE TABLE", "1 TB"], technical: ["1 TB of Parquet files", "illustrative"] }];
  return (
    <>
      <World>
        <Hoverable info={{ objectId: "storage-yard", factory: "THE TABLE", real: "A 1 TB Delta table (illustrative)", description: "Large Parquet files, far more than the cluster can read in one go" }}>
          <Stack f={TABLE_STACK} layer="silver" />
        </Hoverable>
        <QueueLine bytes={finished ? [] : Array.from({ length: QUEUE_MAX }, () => plan.split)} started={0} />
        {started &&
          Array.from({ length: plan.cores }, (_, g) => {
            const { bay, core } = slotOf(g, CORES_PER_WORKER);
            const [c, r] = slotTop(bay, core);
            return <Pallet key={g} c={c} r={r} h={BAY_H} size={size} scale={PAD_SCALE} state={finished ? "done" : "running"} hover={false} />;
          })}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <SlotsPlate plan={plan} />
      <Screen>
        {!finished && <AnchoredCount station={ST} at={[10.6, 19.9, 0]} count={plan.tasks} dy={14} />}
        {/* Predict freezes and dims the scene, except the cluster, which holds a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-p0302-s4-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <rect x={veil[0]} y={veil[1]} width={veil[2] - veil[0]} height={veil[3] - veil[1]} rx={8} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-p0302-s4-veil)" />
          <motion.rect x={veil[0]} y={veil[1]} width={veil[2] - veil[0]} height={veil[3] - veil[1]} rx={8} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const plan = usePlan();
  const { started } = usePhase();
  const wave = useWave(plan);
  const set = usePartitions((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it; a locked-in answer stays locked.
  const restart = (sizeMB: number, workers: number) => {
    player.reset();
    set({ sizeMB, workers });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Wave" value={started ? `${wave} of ${plan.waves}` : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <>
            <ControlSegmented<string> label="What-if · Partition size" value={String(plan.sizeMB)} onChange={(v) => restart(Number(v), plan.workers)} options={SIZE_CHOICES_MB.map((m) => ({ value: String(m), label: `${m} MB` }))} />
            <ControlSegmented<string> label="What-if · Workers" value={String(plan.workers)} onChange={(v) => restart(plan.sizeMB, Number(v))} options={WORKER_CHOICES.map((w) => ({ value: String(w), label: `${w}` }))} />
          </>
        )}
        <ControlButton onClick={() => restart(plan.sizeMB, plan.workers)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const plan = usePlan();
  const { started, finished } = usePhase();
  const p = predictOf(PANELS[4]);
  const reveal = PANELS[4].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const known = predictLocked;
  const facts: Fact[] = [
    { id: "tasks", label: "Tasks", value: known ? fmtInt(plan.tasks) : "—", sub: known ? `1 TB ÷ ${plan.sizeMB} MB, one task each` : "after your answer" },
    { id: "waves", label: "Waves", value: known ? plan.waves : "—", sub: known ? `${fmtInt(plan.tasks)} ÷ ${plan.cores} slots` : "after your answer", better: "lower", live: started && !finished },
    { id: "slots", label: "Task slots", value: plan.cores, unit: "cores", sub: `${plan.workers} workers × ${CORES_PER_WORKER} cores` },
    { id: "split", label: "Cut size", value: known ? fmtSize(plan.split) : "—", sub: known ? `${fmtSize(TB / plan.cores)} per core would be far above it` : "set by the ceiling or the cores" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● Table: 1 TB of Parquet files (illustrative)" },
    { at: 2, line: `● Cluster: ${plan.workers} workers × ${CORES_PER_WORKER} cores = ${plan.cores} slots` },
    { at: P + 1, line: `● Read planned: ${fmtInt(plan.tasks)} input partitions of ${plan.sizeMB} MB` },
    { at: T.go, line: `● Wave 1 of ${plan.waves} starts` },
    { at: T.go + T.run, line: `✓ Wave ${plan.waves} done · ${fmtInt(plan.tasks)} tasks` },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP4_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "Big table",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "plan", label: "Plan", at: P + 1 },
      { id: "run", label: "Waves", at: T.go },
      { id: "done", label: "Done", at: T.go + T.run },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["storage-yard", "pallet", "workstation", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[4],
};
