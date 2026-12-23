"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { SLAS, TRIGGERS, bayAt, triggerFor, type SlaId, type TriggerId } from "../campus-blueprint";
import { SlaCard } from "./cards";
import { Flow, evenRuns, type Run } from "./flow";
import { fmtHours, fmtMin, TRIGGER_NAME } from "./model";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { useBsp } from "./store";
import { ST_BAY } from "./world";

/* Step 6 · Predict: a 5-minute SLA and a daily SLA: which trigger for each? The answer is the kit's `triggerFor` (the cheapest MODELLED trigger that meets the SLA). The run starts after the learner locks in an answer. */

const ST = ST_BAY.lakehouse;
const P = 900;
const T = { run: P + 400, check: P + 5200, end: P + 7600 } as const;
const CORRECT = "1";

const runsOf = (trig: TriggerId): Run[] =>
  trig === "continuous" ? evenRuns(4, T.run, 1500, 3400) : trig === "hourly" ? evenRuns(2, T.run, 3000, 3400, 1, 4, 0.9) : [{ n: 1, t0: T.run, t1: T.run + 5800, rows: 6, scale: 1.1 }];

function Scene() {
  const sla = useBsp((s) => s.sla);
  const { predictLocked } = useLessonRuntime();
  const trig = triggerFor(sla);
  const checked = usePassed([T.check]) > 0;
  const items: PlateItem[] = predictLocked
    ? [{ id: "gate", at: bayAt("lakehouse", 3.6, 6.2, 1.3), dx: -20, dy: -60, ring: "var(--success-text)", factory: [SLAS[sla].label.toUpperCase(), TRIGGER_NAME[trig].toUpperCase()], technical: [SLAS[sla].label, trig === "continuous" ? "default trigger, always on" : ".trigger(availableNow=True)"] }]
    : [];
  return (
    <>
      <World>{predictLocked && <Flow key={`${sla}-${trig}`} pattern="lakehouse" lane="line" runs={runsOf(trig)} />}</World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>{predictLocked && <SlaCard sla={sla} reveal={checked} />}</Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const sla = useBsp((s) => s.sla);
  const set = useBsp((s) => s.set);
  const restart = (next: SlaId) => {
    player.reset();
    set({ sla: next });
    player.play();
  };
  const trig = triggerFor(sla);
  return (
    <>
      <MiniOverlay label="Trigger · modelled" value={predictLocked ? TRIGGER_NAME[trig] : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<SlaId>
            label="What-if · SLA"
            value={sla}
            onChange={restart}
            options={[
              { value: "five-minute", label: "5-minute" },
              { value: "daily", label: "Daily" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart(sla)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const sla = useBsp((s) => s.sla);
  const trig = triggerFor(sla);
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const facts: Fact[] = [
    { id: "sla", label: "SLA on show", value: SLAS[sla].label, sub: SLAS[sla].need },
    { id: "trig", label: "Cheapest trigger that fits · modelled", value: predictLocked ? TRIGGER_NAME[trig] : "—", sub: predictLocked ? TRIGGERS[trig].started : "lock in an answer first" },
    { id: "lat", label: "Event to gold · modelled", value: predictLocked ? fmtMin(TRIGGERS[trig].latencyMin) : "—", sub: `limit ${fmtMin(SLAS[sla].maxLatencyMin)}`, better: "lower" },
    { id: "hours", label: "Cluster-hours a day · modelled", value: predictLocked ? fmtHours(TRIGGERS[trig].clusterHours) : "—", sub: "of 24 h", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: P + 1, line: `● ${SLAS[sla].label}: ${SLAS[sla].need}` },
    { at: T.run, line: `● Same code, trigger: ${TRIGGER_NAME[trig]}` },
    { at: T.check, line: `✓ Cheapest trigger that meets it: ${TRIGGER_NAME[trig]} (modelled)` },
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
  zone: "Predict",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "run", label: "Run", at: T.run },
      { id: "check", label: "Check", at: T.check },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["trigger-gate", "conveyor-belt", "batch-tray"]), context: [] },
  realNames: REAL_NAMES[6],
};
