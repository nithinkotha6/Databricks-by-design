"use client";

import { useGate, useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { StreamLogbook, type LogRow } from "../conveyor-hall";
import { usePassedEach } from "../change-desk";
import { MICRO, s8Rounds } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { planRounds, RunWorld, useRunView, VIEW } from "./run";
import { useMerge, type Onoff } from "./store";
import { DESK_PT } from "./s1-setup";

/* Step 8 · Mechanism — foreachBatch runs one MERGE per micro-batch; the cluster dies after the MERGE, the batch replays: a sequence guard makes the replay change nothing. */

const ST = VIEW;
const LOG_AT = [15.5, 4.2, 1.05] as const;
const FIRST = planRounds(s8Rounds(true))[0];
const CRASH = FIRST.end + 300;
const RESTART = CRASH + 1400;
const REPLAY = RESTART + 600;
const END = Math.max(...[true, false].map((g) => planRounds(s8Rounds(g), [0, REPLAY])[1].end)) + 600;
const OPTIONS: Array<{ value: Onoff; label: string }> = [
  { value: "off", label: "Guard off" },
  { value: "on", label: "Guard on" },
];
const HISTORY: LogRow[] = [{ n: MICRO - 1, planned: true, done: true }];

function useRun() {
  const guard = useMerge((s) => s.replayGuard);
  const rounds = s8Rounds(guard === "on");
  const plans = planRounds(rounds, [0, REPLAY]);
  const view = useRunView(rounds, plans);
  const [crashed, restarted] = usePassedEach([CRASH, RESTART]);
  return { guard, rounds, plans, view, crashed, restarted };
}

function Scene() {
  const { guard, rounds, plans, view, crashed, restarted } = useRun();
  const [replayed] = view.ended.slice(1);
  const [planned] = usePassedEach([300]);
  const log: LogRow[] = [...HISTORY, { n: MICRO, planned, done: !!replayed }];
  const m = rounds[1].result.metrics;
  const items: PlateItem[] = [
    { id: "desk", at: DESK_PT, dx: -30, dy: -96, factory: ["ONE MERGE PER BATCH"], technical: ["foreachBatch(upsert)", "MERGE INTO contoso.silver.orders"] },
    { id: "book", at: LOG_AT, dx: -215, dy: -20, factory: [`B${MICRO}: PLANNED${replayed ? ", DONE" : ""}`], technical: [`offsets/${MICRO} written`, replayed ? `commits/${MICRO} written` : `commits/${MICRO} not yet`] },
    ...(crashed && !restarted ? [{ id: "down", at: DESK_PT, dx: 40, dy: -150, ring: "var(--danger-text)", factory: ["CLUSTER DOWN:", "MERGE DONE, B7 NOT MARKED DONE"], technical: ["MERGE committed", `commits/${MICRO} missing`] } satisfies PlateItem] : []),
    ...(replayed
      ? [
          guard === "on"
            ? ({ id: "re", at: DESK_PT, dx: 40, dy: -150, ring: "var(--success-text)", factory: ["SAME BATCH AGAIN:", "NO CARD CHANGED"], technical: ["guard: seq not above last_seq", `numTargetRowsUpdated ${m.numTargetRowsUpdated} (modelled)`] } satisfies PlateItem)
            : ({ id: "re", at: DESK_PT, dx: 40, dy: -150, ring: "var(--warning-text)", factory: ["SAME BATCH AGAIN:", "SAME CARDS REWRITTEN"], technical: ["no guard: every match updates", `numTargetRowsUpdated ${m.numTargetRowsUpdated} (modelled)`] } satisfies PlateItem),
        ]
      : []),
  ];
  return (
    <>
      <World>
        <StreamLogbook c={LOG_AT[0]} r={LOG_AT[1]} h={LOG_AT[2]} rows={log} max={2} mode="batch" post />
        <RunWorld rounds={rounds} plans={plans} view={view} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { guard, crashed, restarted } = useRun();
  const { waiting } = useGate("restart");
  const set = useMerge((s) => s.set);
  const restart = (choice: Onoff) => {
    player.reset();
    set({ replayGuard: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Cluster" value={crashed && !restarted ? "DOWN" : restarted ? "restarted" : "running"} />
      <ControlsOverlay>
        <ControlSegmented<Onoff> label="What-if · Sequence guard" value={guard} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => player.release("restart")} disabled={!waiting}>
          Restart the cluster
        </ControlButton>
        <ControlButton onClick={() => restart(guard)}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { guard, rounds, plans, view, crashed, restarted } = useRun();
  const [first, replayed] = view.ended;
  const a = rounds[0].result.metrics;
  const b = rounds[1].result.metrics;
  const facts: Fact[] = [
    { id: "run1", label: "First run: rows updated", value: first ? a.numTargetRowsUpdated : "—", sub: "numTargetRowsUpdated (modelled)", live: !first },
    { id: "run2", label: "Replay: rows updated", value: replayed ? b.numTargetRowsUpdated : "—", sub: guard === "on" ? "the guard rejects both slips" : "the same rows, written again", better: "lower", live: restarted && !replayed },
    { id: "cluster", label: "Cluster", value: crashed && !restarted ? "down" : restarted ? "restarted" : "up", sub: crashed ? "B7 planned, not done" : "B7 is on the desk", live: !crashed },
    { id: "state", label: "Cards after the replay", value: replayed ? "Same" : "—", sub: "a keyed upsert lands on the same rows" },
  ];
  const log = useTimedLog("s8", [
    { at: 0, line: `● B${MICRO} is planned: foreachBatch will run one MERGE` },
    { at: FIRST.end - 300, line: "✓ The MERGE committed" },
    { at: CRASH, line: `✕ The cluster dies before B${MICRO} is marked done` },
    { at: RESTART + 300, line: `● Restart: B${MICRO} runs again with the same slips` },
    { at: plans[1].end - 300, line: guard === "on" ? "⦸ The guard rejected both slips: no card changed" : "▲ No guard: both cards were rewritten" },
  ]);
  return <MigPanel specs={PANELS} n={8} facts={facts} log={log} />;
}

export const step8: StepDef = {
  station: ST,
  zone: "Desk",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "plan", label: "Planned", at: 300 },
      { id: "merge", label: "MERGE", at: FIRST.merge },
      { id: "crash", label: "Crash", at: CRASH },
      { id: "restart", label: "Restart", at: RESTART - 20, gate: "restart", soft: true },
      { id: "replay", label: "Replay", at: REPLAY },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["stream-logbook", "change-slip", "reconciliation-desk", "record"]), context: [] },
  realNames: REAL_NAMES[8],
};
