"use client";

import { motion } from "framer-motion";
import { Screen, World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate } from "@/sim/context";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { STATIONS, WarehouseBay, frameAt, modelDbuPerHour, queueSlot, warehouseFrameAt, windowOf, type SizeId, type WarehouseResult } from "../service-counter";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { crowdRun, doneMin, fmtMin, slowRun } from "./model";
import { useWa, type Fix, type Problem } from "./store";
import { Card, useModelMin, useRestart } from "./stage";

/* Step 6 · Predict: one slow query vs 50 users waiting. The answer comes from `simulateWarehouse`: a bigger size shortens the heavy query, more clusters shorten the line. */

const ST = STATIONS.front;
const P = 900;
const USERS = 50;
const PACE = { users: 1100, slow: 300 } as const;
const T = { end: P + 10400 } as const;
const CORRECT = "2";

interface Setup {
  size: SizeId;
  clusters: number;
}
const BASE: Setup = { size: "Small", clusters: 1 };
const SETUPS: Record<Fix, Setup> = { size: { size: "Large", clusters: 1 }, clusters: { size: "Small", clusters: 5 } };

const crowdOf = (s: Setup): WarehouseResult => crowdRun(USERS, s.clusters, s.size, 1, 9);
const slowOf = (s: Setup): WarehouseResult => slowRun(s.size, s.clusters);

function useRun() {
  const { predictLocked } = useLessonRuntime();
  const problem = useWa((s) => s.problem);
  const fix = useWa((s) => s.fix);
  const setup = predictLocked ? SETUPS[fix] : BASE;
  const result = problem === "slow" ? slowOf(setup) : crowdOf(setup);
  const min = useModelMin(P, PACE[problem], 0.25);
  const frame = warehouseFrameAt(result, predictLocked ? min : 1);
  const previous = warehouseFrameAt(result, Math.max(0, (predictLocked ? min : 1) - 0.5));
  return { predictLocked, problem, fix, setup, result, frame, previous };
}

function Scene() {
  const { predictLocked, problem, setup, frame, previous } = useRun();
  const { waiting } = useGate("predict");
  const win = windowOf(0);
  const [qc, qr] = queueSlot(7);
  const [vx, vy] = frameAt(ST, 19, 9.5, 0.5);
  const slowBase = doneMin(slowOf(BASE));
  const slowNow = doneMin(slowOf(setup));
  const waitBase = crowdOf(BASE).maxWaitMin;
  const waitNow = crowdOf(setup).maxWaitMin;
  const rows: Array<readonly [string, string]> = [
    ["One slow query ends after", fmtMin(slowNow)],
    [`Longest wait of ${USERS} users`, fmtMin(waitNow)],
  ];
  if (predictLocked) rows.push(["Before: slow query, wait", `${fmtMin(slowBase)}, ${fmtMin(waitBase)}`]);
  const items: PlateItem[] = [
    { id: "queue", at: [qc, qr, 0.6], dx: 40, dy: 10, factory: [`${USERS} USERS WAITING`, "MODELLED"], technical: [`${USERS} concurrent queries`, "modelled"] },
    { id: "slow", at: [(win.c0 + win.c1) / 2, win.r0 + 2.4, 2.2], dx: -30, dy: -80, factory: ["ONE SLOW QUERY", "ANY WINDOW"], technical: ["one heavy query", "runs on one cluster"] },
  ];
  return (
    <>
      <World>
        <WarehouseBay frame={frame} previous={previous} type="classic" size={setup.size} maxClusters={5} />
      </World>
      <AnchoredPlates station={ST} items={items.filter((i) => (problem === "slow" ? i.id === "slow" : i.id === "queue"))} />
      <Screen>
        {/* Predict freezes and dims the scene, except the counter and its line, which hold a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-s6-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={vx} cy={vy} rx={120} ry={130} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-s6-veil)" />
          <motion.ellipse cx={vx} cy={vy} rx={120} ry={130} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
        <Card
          x={50}
          y={600}
          w={340}
          title={`${setup.clusters} × ${setup.size.toUpperCase()} · MODELLED`}
          rows={rows}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { predictLocked, problem, fix, frame } = useRun();
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  return (
    <>
      <MiniOverlay label="Waiting in line" value={String(frame.queued)} />
      <ControlsOverlay>
        {predictLocked && (
          <>
            <ControlSegmented<Problem>
              label="What-if · Problem"
              value={problem}
              onChange={(v) => restart({ problem: v, fix })}
              options={[
                { value: "slow", label: "One slow query" },
                { value: "users", label: "50 users" },
              ]}
            />
            <ControlSegmented<Fix>
              label="What-if · Fix"
              value={fix}
              onChange={(v) => restart({ problem, fix: v })}
              options={[
                { value: "size", label: "Bigger size" },
                { value: "clusters", label: "More clusters" },
              ]}
            />
          </>
        )}
        <ControlButton onClick={() => restart({ problem, fix })} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { setup } = useRun();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const slowBase = doneMin(slowOf(BASE));
  const slowNow = doneMin(slowOf(setup));
  const waitBase = crowdOf(BASE).maxWaitMin;
  const waitNow = crowdOf(setup).maxWaitMin;
  const facts: Fact[] = [
    { id: "setup", label: "Warehouse", value: `${setup.clusters} × ${setup.size}`, sub: `${setup.clusters} ${setup.clusters === 1 ? "window" : "windows"} of ${setup.size}` },
    { id: "slow", label: "Slow query ends after (modelled)", value: fmtMin(slowNow), sub: `before: ${fmtMin(slowBase)} on 1 Small`, better: "lower" },
    { id: "wait", label: `Longest wait of ${USERS} users (modelled)`, value: fmtMin(waitNow), sub: `before: ${fmtMin(waitBase)} on 1 Small`, better: "lower" },
    { id: "rate", label: "DBU per hour (modelled)", value: setup.clusters * modelDbuPerHour(setup.size), sub: "windows × the size's rate" },
  ];
  const l = PANELS[6].log;
  const log = useTimedLog("s6", [
    { at: P + 1, line: l[0] },
    { at: P + 400, line: l[1] },
    { at: P + 3000, line: l[2] },
    { at: P + 6000, line: l[3] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "Counter",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "fix", label: "Fix runs", at: P + 1 },
      { id: "compare", label: "Compare", at: P + 6000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "counter-window", "size-plate", "queue-lane", "query-token"]), context: [] },
  realNames: REAL_NAMES[6],
};
