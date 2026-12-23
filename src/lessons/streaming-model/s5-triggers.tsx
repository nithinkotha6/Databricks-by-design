"use client";

import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { usePassedEach, type LogRow } from "../conveyor-hall";
import { TriggerTimeline } from "./cards";
import { Hall } from "./hall";
import { ARRIVALS, CYCLE, FILE_ROWS, LEAD, planOf, type TrayPlan } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream, type MaxFiles, type TriggerId } from "./store";
import { ST, stopAt } from "./world";

/* Step 5 · Mechanism — the trigger decides when the gate releases a tray. Default and interval run over illustrative arrivals; the availableNow runs are the real captured batches. */

const T = { end: 12000 } as const;

const GATE_TEXT: Record<TriggerId, { factory: string[]; technical: string[] }> = {
  default: { factory: ["NEXT TRAY AS SOON", "AS THE LAST ONE IS DONE"], technical: ["Default trigger", "no .trigger() call"] },
  interval: { factory: ["ONE TRAY PER TICK", "NO NEW DATA, NO TRAY"], technical: ['processingTime="1 minute"', "no new data: no batch"] },
  now: { factory: ["DRAIN, THEN STOP", "EVERYTHING AVAILABLE NOW"], technical: ["availableNow=True", "all available data, then stop"] },
};

const LABEL: Record<TriggerId, string> = { default: "default", interval: "every 1 min", now: "availableNow" };

function usePlan() {
  const trigger = useStream((s) => s.trigger);
  const max = useStream((s) => s.max);
  const again = useStream((s) => s.again);
  return { trigger, max, again, plan: planOf(trigger, max, again) };
}

function Scene() {
  const { trigger, plan } = usePlan();
  const trays: TrayPlan[] = plan.batches.map((b) => ({ n: b.n, rows: b.rows, t0: b.t0, crates: 1 }));
  const landed = usePassedEach(trigger === "now" ? [] : ARRIVALS).filter(Boolean).length;
  const drained = usePassed(plan.drainedAt === null ? [] : [plan.drainedAt]) > 0;
  const seedLog: LogRow[] = Array.from({ length: plan.seeded }, (_, n) => ({ n, planned: true, done: true }));
  const fill = trigger === "now" ? 0.15 + plan.backlog * 0.14 : 0.08 + landed * 0.2;
  const items: PlateItem[] = [
    { id: "gate", at: stopAt("gate", 1.3), dx: -150, dy: 78, ...GATE_TEXT[trigger] },
    ...(plan.drainedAt !== null && drained ? [{ id: "drained", at: stopAt("sink", 0.8) as readonly [number, number, number], dx: 14, dy: -64, ring: "var(--success-text)", factory: ["DRAINED", "THE BELT STOPS BY ITSELF"], technical: ["Query no longer active", "all available data processed"] }] : []),
  ];
  return (
    <>
      <World>
        <Hall key={`${trigger}-${plan.basis}`} trays={trays} endAt={plan.drainedAt} label={LABEL[trigger]} fill={fill} seedLog={seedLog} seedCrates={plan.seeded} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <TriggerTimeline plan={plan} trigger={trigger} duration={T.end} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { trigger, max, again, plan } = usePlan();
  const set = useStream((s) => s.set);
  const apply = (patch: { trigger?: TriggerId; max?: MaxFiles; again?: boolean }) => {
    player.reset();
    set({ again: false, ...patch });
    player.play();
  };
  const showMe = () => {
    const seq: TriggerId[] = ["default", "interval", "now"];
    seq.forEach((t, i) => schedule(() => apply({ trigger: t, max: "all" }), i * 5200));
  };
  return (
    <>
      <MiniOverlay label="Batches run" value={`${plan.batches.length}${plan.drainedAt !== null ? " · then stopped" : " · still running"}`} />
      <ControlsOverlay>
        <ControlSegmented<TriggerId>
          label="Trigger"
          value={trigger}
          onChange={(v) => apply({ trigger: v, max: "all" })}
          options={[
            { value: "default", label: "Default" },
            { value: "interval", label: "Interval" },
            { value: "now", label: "availableNow" },
          ]}
        />
        {trigger === "now" && (
          <ControlSegmented<MaxFiles>
            label="Files per batch"
            value={max}
            onChange={(v) => apply({ trigger: "now", max: v })}
            options={[
              { value: "all", label: "All" },
              { value: "2", label: "2" },
            ]}
          />
        )}
        {trigger === "now" && (
          <ControlButton onClick={() => apply({ trigger: "now", max: "2", again: !again })} disabled={max !== "2" && !again}>
            {again ? "Back to the first run" : "Run again later"}
          </ControlButton>
        )}
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { trigger, max, again, plan } = usePlan();
  const rows = plan.batches.map((b) => b.rows);
  const facts: Fact[] = [
    { id: "trigger", label: "Trigger", value: trigger === "default" ? "Default" : trigger === "interval" ? "processingTime" : "availableNow", sub: trigger === "default" ? "next batch as soon as the last is done" : trigger === "interval" ? "a batch per interval with new data" : "drain what is available, then stop" },
    { id: "batches", label: "Batches run", value: plan.batches.length, sub: rows.length ? `${rows.join(" + ")} rows` : "none" },
    { id: "end", label: "After the last batch", value: plan.drainedAt !== null ? "Stopped" : "Still running", sub: plan.drainedAt !== null ? "DRAINED: the query is no longer active" : "waits for new data" },
    { id: "basis", label: "Numbers from", value: plan.drainedAt !== null ? "A real run" : "Modelled", sub: plan.basis },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: trigger === "now" ? `● ${plan.backlog} ${again ? "new " : ""}file${plan.backlog === 1 ? "" : "s"} are waiting (${plan.backlog * FILE_ROWS} rows)` : "● Files land on the input table" },
    { at: LEAD + CYCLE, line: trigger === "now" ? `● ${max === "2" || again ? "Batches of at most 2 files" : "One batch takes everything"}` : trigger === "interval" ? "● The gate waits for the tick, then takes every file that landed" : "● The gate releases a tray whenever the last one is done" },
    { at: plan.drainedAt ?? T.end - 2000, line: plan.drainedAt !== null ? "✓ Nothing left: the belt stops with a DRAINED stamp" : "✓ Still running: it waits for the next file" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Trigger",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "trigger", label: "Trigger", at: 0 },
      { id: "batches", label: "Batches", at: LEAD },
      { id: "end", label: "End state", at: T.end - 2400 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["trigger-gate", "batch-tray", "conveyor-belt", "stream-logbook"]), context: [] },
  realNames: REAL_NAMES[5],
};
