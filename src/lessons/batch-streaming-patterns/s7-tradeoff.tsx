"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { PATTERN_IDS, TRIGGERS, bayAt, blueprintIndices, patternClusterHours, type TriggerId } from "../campus-blueprint";
import { IndexCard, patternNote, type IndexRow } from "./cards";
import { Flow, evenRuns, type Run } from "./flow";
import { fmtHours, fmtMin, TRIGGER_NAME, TRIGGER_SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_ALL_UP } from "./world";

/* Step 7 · Trade-off: same code, different trigger. Lambda and Kappa always keep their stream running; the lakehouse takes the trigger you choose. Latency, cost and complexity are the kit's MODELLED indices. */

const ST = ST_ALL_UP;
const T = { end: 9000 } as const;

const runsOf = (trig: TriggerId): Run[] =>
  trig === "continuous" ? evenRuns(4, 700, 1900, 3800) : trig === "hourly" ? evenRuns(2, 800, 3600, 3800, 1, 4, 0.9) : [{ n: 1, t0: 900, t1: 8000, rows: 6, scale: 1.1 }];

function Scene() {
  const trig = useBsp((s) => s.trig7);
  const rows: IndexRow[] = PATTERN_IDS.map((id) => ({ id, indices: blueprintIndices(id, trig), note: patternNote(id, trig) }));
  const items: PlateItem[] = [
    { id: "lambda", at: bayAt("lambda", 7.5, 0.4, 0), dx: -62, dy: -34, factory: ["BOTH LINES ALWAYS ON", "NO TRIGGER TO CHOOSE"], technical: ["Lambda", "speed layer + batch recompute"] },
    { id: "kappa", at: bayAt("kappa", 7.5, 0.4, 0), dx: -62, dy: -34, factory: ["STREAM ALWAYS ON", "NO TRIGGER TO CHOOSE"], technical: ["Kappa", "one always-running stream"] },
    { id: "lake", at: bayAt("lakehouse", 7.5, 0.4, 0), dx: -62, dy: -34, ring: "var(--success-text)", factory: [TRIGGER_NAME[trig].toUpperCase(), "THE ONLY LINE THAT CHANGED"], technical: [TRIGGERS[trig].line, "same code, new trigger"] },
  ];
  return (
    <>
      <World>
        <Flow pattern="lambda" lane="batch" runs={[{ n: 1, t0: 600, t1: 8200, rows: 6, scale: 1.1 }]} />
        <Flow pattern="lambda" lane="speed" runs={evenRuns(4, 700, 1700, 2600, 2)} />
        <Flow pattern="kappa" lane="stream" runs={evenRuns(4, 700, 1900, 3800)} />
        <Flow key={trig} pattern="lakehouse" lane="line" runs={runsOf(trig)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <IndexCard rows={rows} sub="an invented scale · only the lakehouse's row moves with the trigger" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const trig = useBsp((s) => s.trig7);
  const set = useBsp((s) => s.set);
  const apply = (next: TriggerId) => {
    player.reset();
    set({ trig7: next });
    player.play();
  };
  const showMe = () => (["continuous", "hourly", "daily"] as TriggerId[]).forEach((t, i) => schedule(() => apply(t), i * 4800));
  return (
    <>
      <MiniOverlay label="Cluster-hours a day · modelled" value={fmtHours(TRIGGERS[trig].clusterHours)} />
      <ControlsOverlay>
        <ControlSegmented<TriggerId>
          label="Lakehouse trigger"
          value={trig}
          onChange={apply}
          options={[
            { value: "continuous", label: TRIGGER_SHORT.continuous },
            { value: "hourly", label: TRIGGER_SHORT.hourly },
            { value: "daily", label: TRIGGER_SHORT.daily },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const trig = useBsp((s) => s.trig7);
  const t = TRIGGERS[trig];
  const facts: Fact[] = [
    { id: "trig", label: "Trigger", value: TRIGGER_NAME[trig], sub: t.started },
    { id: "lat", label: "Event to gold · modelled", value: fmtMin(t.latencyMin), sub: "typical, from the kit's model", better: "lower" },
    { id: "hours", label: "Cluster-hours a day · modelled", value: fmtHours(t.clusterHours), sub: `Lambda ${fmtHours(patternClusterHours("lambda"))} · Kappa ${fmtHours(patternClusterHours("kappa"))}`, better: "lower" },
    { id: "code", label: "Codebases", value: 1, sub: "the same code at every trigger", better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: "● One codebase, three triggers to choose from" },
    { at: 2500, line: `● Trigger: ${TRIGGER_NAME[trig]}` },
    { at: 6500, line: `✓ ${fmtMin(t.latencyMin)} to gold for ${fmtHours(t.clusterHours)} of cluster a day (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "dial", label: "The trigger", at: 0 },
      { id: "run", label: "Run", at: 700 },
      { id: "cost", label: "Cost", at: 6500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["trigger-gate", "conveyor-belt", "power-meter"]), context: [] },
  realNames: REAL_NAMES[7],
};
