"use client";

import { Screen, World } from "@/sim/Stage";
import { usePassed } from "@/sim/context";
import { Slider } from "@/components/ui/Slider";
import { Switch } from "@/components/ui/Switch";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BatchTray } from "../conveyor-hall";
import { Mover, bayAt, DISAGREE_PCT } from "../campus-blueprint";
import { DriftCard } from "./cards";
import { Flow, evenRuns } from "./flow";
import { driftView, fmtUsd } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_BAY } from "./world";

/* Step 3 · Break it: two codebases drift until the numbers disagree. Each business-rule change ships to the batch code; the speed layer's code is a separate copy, so it lands a little differently (MODELLED by the kit's `lambdaDrift`). */

const ST = ST_BAY.lambda;
const T = { end: 9000, ship: 1500, land: 3200, warn: 5600 } as const;

function useDrift() {
  const days = useBsp((s) => s.days);
  const together = useBsp((s) => s.together);
  return { days, together, drift: driftView(days, together) };
}

const lane = (v: number) => [bayAt("lambda", 1.6, v, 0.5), bayAt("lambda", 4.6, v, 0.5)];

function Scene() {
  const { together, drift } = useDrift();
  const warned = usePassed([T.warn]) > 0;
  const toA = lane(2.9);
  const toB = lane(10.0);
  const last = drift.series[drift.series.length - 1];
  const items: PlateItem[] = [
    { id: "a", at: bayAt("lambda", 5.8, 2.9, 0.4), dx: 18, dy: -30, factory: ["CODE A", "THE RULE IS CHANGED HERE"], technical: ["Batch codebase", "business-rule change shipped"] },
    together
      ? { id: "b", at: bayAt("lambda", 5.8, 10.0, 0.4), dx: 18, dy: 36, ring: "var(--success-text)", factory: ["CODE B", "EDITED BY HAND TOO"], technical: ["Speed codebase", "same change, written a second time"] }
      : { id: "b", at: bayAt("lambda", 5.8, 10.0, 0.4), dx: 18, dy: 36, factory: ["CODE B", "NEVER GOT THE CHANGE"], technical: ["Speed codebase", "a separate copy of the logic"] },
    ...(warned && drift.disagree && last
      ? [{ id: "m", at: bayAt("lambda", 10, 3.6, 0.8), dx: 14, dy: -40, factory: ["NUMBERS DISAGREE", `DAY ${last.day}: ${last.gapPct}% APART`], technical: ["batch view ≠ speed view", `gap ${last.gapPct}% of the day (modelled)`] }]
      : []),
  ];
  return (
    <>
      <World>
        <Flow pattern="lambda" lane="batch" runs={evenRuns(3, 500, 2600, 3200, 1, 3, 0.9)} />
        <Flow pattern="lambda" lane="speed" runs={evenRuns(4, 700, 1900, 2800, 4)} />
        <Mover path={toA} t0={T.ship} t1={T.ship + 1300} ease={false} showAfter={false}>
          <BatchTray n={0} label="RULE" rows={1} scale={0.8} state="planned" hover={false} />
        </Mover>
        {together && (
        <Mover path={toB} t0={T.ship + 500} t1={T.ship + 1800} ease={false} showAfter={false}>
            <BatchTray n={0} label="RULE" rows={1} scale={0.8} state="planned" hover={false} />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <DriftCard drift={drift} />
      </Screen>
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { days, together, drift } = useDrift();
  const set = useBsp((s) => s.set);
  const showMe = () => {
    set({ together: false });
    [3, 10, 16, 30].forEach((d, i) => schedule(() => set({ days: d }), i * 1500));
    schedule(() => set({ together: true }), 6600);
  };
  return (
    <>
      <MiniOverlay label="Gap · modelled" value={`${drift.gapPct}%`} />
      <ControlsOverlay>
        <Slider label="Days running" value={days} min={1} max={30} step={1} onChange={(v) => set({ days: v })} />
        <Switch label="Edit both codebases by hand" checked={together} onChange={(v) => set({ together: v })} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { days, drift } = useDrift();
  const facts: Fact[] = [
    { id: "batch", label: "Batch layer · modelled", value: fmtUsd(drift.batchTotal), sub: `revenue over ${days} day${days === 1 ? "" : "s"}` },
    { id: "speed", label: "Speed layer · modelled", value: fmtUsd(drift.speedTotal), sub: drift.together ? "kept in step by hand" : "same events, separate code" },
    { id: "gap", label: "Gap · modelled", value: `${drift.gapPct}%`, sub: `${fmtUsd(drift.gap)} apart`, better: "lower" },
    { id: "first", label: "First visible gap", value: drift.firstDisagreeDay === null ? "None yet" : `Day ${drift.firstDisagreeDay}`, sub: `visible from ${DISAGREE_PCT}% of a day · ${drift.edits} code edit${drift.edits === 1 ? "" : "s"} so far` },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● Two lines, two codebases, one business rule" },
    { at: T.ship, line: "● A rule change ships to code A" },
    { at: T.land, line: drift.together ? "● The same change is typed into code B too" : "▲ Code B is a separate copy: it lands differently" },
    { at: T.warn, line: drift.disagree ? `✕ The two numbers disagree by ${drift.gapPct}% (modelled)` : "✓ The two numbers still agree" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Drift",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "two", label: "Two codebases", at: 0 },
      { id: "ship", label: "Rule ships", at: T.ship },
      { id: "drift", label: "Numbers drift", at: T.land },
      { id: "warn", label: "Disagree", at: T.warn },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "batch-tray", "report-screen"]), context: [] },
  realNames: REAL_NAMES[3],
};
