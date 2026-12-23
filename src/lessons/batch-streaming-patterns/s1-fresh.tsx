"use client";

import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { PATTERNS, PATTERN_IDS, bayAt, rankPatterns, type PatternId, type TriggerId } from "../campus-blueprint";
import { IndexCard, patternNote, type IndexRow } from "./cards";
import { Flow, evenRuns } from "./flow";
import { TRIGGER_SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp } from "./store";
import { ST_ALL_UP } from "./world";

/* Step 1 · Setup: fresh vs correct. The same order events run through three blueprints; three sliders say how much latency, cost and complexity matter and the modelled indices pick the best fit. */

const ST = ST_ALL_UP;
const T = { end: 9000 } as const;

function useWeights() {
  const wLatency = useBsp((s) => s.wLatency);
  const wCost = useBsp((s) => s.wCost);
  const wComplexity = useBsp((s) => s.wComplexity);
  const trig = useBsp((s) => s.trig1);
  const ranked = rankPatterns({ latency: wLatency, cost: wCost, complexity: wComplexity }, trig);
  return { wLatency, wCost, wComplexity, trig, ranked, best: ranked[0].id };
}

function Scene() {
  const { trig, ranked, best } = useWeights();
  const rows: IndexRow[] = PATTERN_IDS.map((id) => {
    const r = ranked.find((x) => x.id === id)!;
    return { id, indices: r.indices, score: r.score, best: id === best, note: patternNote(id, trig) };
  });
  const items: PlateItem[] = [
    { id: "src", at: bayAt("lambda", 1.1, 6.4, 0.9), dx: -215, dy: 36, factory: ["ORDER EVENTS", "THE SAME IN ALL THREE"], technical: ["contoso.bronze.orders", "the same stream in all three"] },
    { id: "best", at: bayAt(best, 7.5, 0.4, 0), dx: -62, dy: -40, ring: "var(--success-text)", factory: ["BEST FIT FOR YOUR WEIGHTS", "MODELLED INDICES"], technical: ["lowest weighted index", "modelled, not measured"] },
  ];
  return (
    <>
      <World>
        <Flow pattern="lambda" lane="batch" runs={[{ n: 1, t0: 600, t1: 8400, rows: 6, scale: 1.1 }]} />
        <Flow pattern="lambda" lane="speed" runs={evenRuns(4, 700, 1700, 2600, 2)} />
        <Flow pattern="kappa" lane="stream" runs={evenRuns(4, 700, 1900, 3800, 1)} />
        <Flow pattern="lakehouse" lane="line" runs={evenRuns(4, 900, 1900, 3800, 1)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <IndexCard rows={rows} score sub="an invented scale · the same order events, three ways" />
      </Screen>
    </>
  );
}

const PRESETS = [
  { wLatency: 100, wCost: 20, wComplexity: 20 },
  { wLatency: 20, wCost: 100, wComplexity: 20 },
  { wLatency: 20, wCost: 20, wComplexity: 100 },
  { wLatency: 50, wCost: 50, wComplexity: 50 },
];

function Overlays() {
  const schedule = useSchedule();
  const { wLatency, wCost, wComplexity, trig, ranked, best } = useWeights();
  const set = useBsp((s) => s.set);
  const showMe = () => PRESETS.forEach((p, i) => schedule(() => set(p), i * 1800));
  return (
    <>
      <MiniOverlay label="Best fit · modelled" value={`${PATTERNS[best].name} (${ranked[0].score})`} />
      <ControlsOverlay>
        <Slider label="Latency matters" value={wLatency} min={0} max={100} step={10} onChange={(v) => set({ wLatency: v })} />
        <Slider label="Cost matters" value={wCost} min={0} max={100} step={10} onChange={(v) => set({ wCost: v })} />
        <Slider label="Simplicity matters" value={wComplexity} min={0} max={100} step={10} onChange={(v) => set({ wComplexity: v })} />
        <ControlSegmented<TriggerId>
          label="Lakehouse trigger"
          value={trig}
          onChange={(v) => set({ trig1: v })}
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
  const { trig, ranked, best } = useWeights();
  const score = (id: PatternId) => ranked.find((r) => r.id === id)?.score ?? 0;
  const facts: Fact[] = [
    { id: "best", label: "Best fit · modelled", value: PATTERNS[best].name, sub: PATTERNS[best].factory, better: "lower" },
    { id: "lambda", label: "Lambda score", value: score("lambda"), sub: "two codebases, a merge", better: "lower" },
    { id: "kappa", label: "Kappa score", value: score("kappa"), sub: "one codebase, a log", better: "lower" },
    { id: "lake", label: "Lakehouse score", value: score("lakehouse"), sub: `trigger: ${TRIGGER_SHORT[trig].toLowerCase()}`, better: "lower" },
  ];
  const log = useTimedLog("s1", [
    { at: 1, line: "● The same order events enter all three blueprints" },
    { at: 3000, line: "● A fast answer arrives first, a careful one later" },
    { at: 6000, line: `✓ Best fit for your weights: ${PATTERNS[best].name} (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Fresh vs OK",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "events", label: "Order events", at: 0 },
      { id: "flow", label: "Three blueprints", at: 700 },
      { id: "weigh", label: "Weigh them", at: 6000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "batch-tray", "report-screen"]), context: [] },
  realNames: REAL_NAMES[1],
};
