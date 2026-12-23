"use client";

import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { KAPPA_LOG, bayAt, kappaBackfill } from "../campus-blueprint";
import { BackfillCard } from "./cards";
import { Flow, evenRuns } from "./flow";
import { fmtHours } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_BAY } from "./world";

/* Step 4 · Mechanism: Kappa. One stream line over a replayable log; a backfill rewinds the log and replays it through the SAME code into a rebuilt table. The 30-day retention and the replay speed are illustrative / MODELLED. */

const ST = ST_BAY.kappa;
const T = { end: 9000, replay: 2200 } as const;
const LANE_OPTIONS = ["1", "2", "4"] as const;
type Lanes = (typeof LANE_OPTIONS)[number];

function useKappa() {
  const back = useBsp((s) => s.back);
  const lanes = useBsp((s) => s.lanes);
  return { back, lanes, plan: kappaBackfill(back, lanes) };
}

function Scene() {
  const { back, lanes, plan } = useKappa();
  const items: PlateItem[] = [
    { id: "log", at: bayAt("kappa", 9.6, 1.9, 0.4), dx: 18, dy: -26, factory: ["REPLAYABLE LOG", "KEEPS 30 DAYS · ILLUSTRATIVE"], technical: ["Event Hubs / Kafka topic", "retention is a setting (30 days here, illustrative)"] },
    { id: "stream", at: bayAt("kappa", 11.4, 5.4, 0.3), dx: 18, dy: 28, factory: ["ONE STREAM LINE", "ALWAYS ON"], technical: ["One streaming job", "the only codebase"] },
    plan.possible
      ? { id: "replay", at: bayAt("kappa", 4.6, 9.2, 0.3), dx: -130, dy: 44, factory: ["REPLAY", `${back} DAYS BACK, SAME CODE`], technical: ["Backfill = replay", "same job, offsets rewound"] }
      : { id: "replay", at: bayAt("kappa", 4.6, 9.2, 0.3), dx: -130, dy: 44, ring: "var(--danger-text)", factory: ["LOG TOO SHORT", `NOTHING TO REPLAY ${back} DAYS BACK`], technical: ["Retention exceeded", "events older than the log keeps are gone"] },
  ];
  return (
    <>
      <World>
        <Flow pattern="kappa" lane="stream" runs={evenRuns(4, 500, 1900, 4200, 1)} />
        {plan.possible && <Flow pattern="kappa" lane="replay" runs={evenRuns(3, T.replay, 1500, Math.max(1800, 4200 / lanes), 11, 3, 0.8)} />}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <BackfillCard back={back} plan={plan} lanes={lanes} />
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { back, lanes, plan } = useKappa();
  const set = useBsp((s) => s.set);
  const showMe = () => {
    [3, 14, 40].forEach((d, i) => schedule(() => set({ back: d }), i * 1800));
    schedule(() => set({ back: 14, lanes: 4 }), 5400);
  };
  return (
    <>
      <MiniOverlay label="Replay · modelled" value={plan.possible ? fmtHours(plan.hours) : "not possible"} />
      <ControlsOverlay>
        <Slider label="Days to backfill" value={back} min={1} max={45} step={1} onChange={(v) => set({ back: v })} />
        <ControlSegmented<Lanes>
          label="Replay lanes"
          value={String(lanes) as Lanes}
          onChange={(v) => set({ lanes: Number(v) })}
          options={LANE_OPTIONS.map((l) => ({ value: l, label: l === "1" ? "1 lane" : `${l} lanes` }))}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { back, lanes, plan } = useKappa();
  const facts: Fact[] = [
    { id: "back", label: "Backfill", value: `${back} day${back === 1 ? "" : "s"}`, sub: plan.possible ? "inside what the log keeps" : "older than the log keeps" },
    { id: "log", label: "Log keeps · illustrative", value: `${KAPPA_LOG.retentionDays} days`, sub: "a setting of the log" },
    { id: "hours", label: "Replay time · modelled", value: plan.possible ? fmtHours(plan.hours) : "—", sub: `${lanes} lane${lanes === 1 ? "" : "s"}`, better: "lower" },
    { id: "code", label: "Codebases", value: 1, sub: "the replay reuses the live code" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: "● One stream line reads the log, always on" },
    { at: T.replay, line: plan.possible ? `● A replay rewinds the log ${back} days and runs the same code` : "▲ The log does not reach back that far" },
    { at: 6500, line: plan.possible ? "✓ The rebuilt table is swapped in (modelled)" : "✕ The history has to be rebuilt another way" },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Kappa",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "stream", label: "One stream", at: 0 },
      { id: "replay", label: "Replay", at: T.replay },
      { id: "swap", label: "Swap in", at: 6500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["message-rail", "conveyor-belt", "batch-tray"]), context: [] },
  realNames: REAL_NAMES[4],
};
