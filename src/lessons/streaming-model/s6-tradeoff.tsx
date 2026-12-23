"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Slider } from "@/components/ui/Slider";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { TradeCard } from "./cards";
import { Hall } from "./hall";
import { CYCLE, fmtDur, fmtFresh, fmtHours, fmtPct, FRESH, LEAD, tradeOf, type TrayPlan } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStream, type RunWho } from "./store";
import { ST, stopAt } from "./world";

/* Step 6 · Trade-off — an always-on stream against a scheduled availableNow run: a freshness dial over the kit's MODELLED latency and cluster-hours (invented constants). */

const T = { end: 12000 } as const;

function useTrade() {
  const fresh = useStream((s) => s.fresh);
  const runWho = useStream((s) => s.runWho);
  return { fresh, runWho, trade: tradeOf(fresh, runWho) };
}

function Scene() {
  const { fresh, trade } = useTrade();
  const always = trade.mode === "always-on";
  const trays: TrayPlan[] = always ? [0, 1, 2, 3].map((i) => ({ n: 41 + i, rows: 8, t0: LEAD + i * CYCLE, crates: 1 })) : [{ n: 41, rows: 36, t0: LEAD, crates: 3 }];
  const items: PlateItem[] = [
    always
      ? { id: "on", at: stopAt("gate", 1.3), dx: -150, dy: 78, factory: ["ALWAYS ON", "THE CLUSTER NEVER STOPS"], technical: [`${fresh === 0 ? "Default" : "processingTime"} trigger`, "compute up all day"] }
      : { id: "off", at: stopAt("gate", 1.3), dx: -150, dy: 78, factory: ["SCHEDULED RUN", "BELT OFF BETWEEN RUNS"], technical: ["availableNow", "compute stops when drained"] },
  ];
  return (
    <>
      <World>
        <Hall key={always ? "on" : "off"} trays={trays} endAt={always ? null : LEAD + CYCLE} label={always ? (fresh === 0 ? "default" : `every ${fmtFresh(FRESH[fresh])}`) : "availableNow"} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <TradeCard trade={trade} freshness={fmtFresh(FRESH[fresh])} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { fresh, runWho, trade } = useTrade();
  const set = useStream((s) => s.set);
  const apply = (patch: { fresh?: number; runWho?: RunWho }) => {
    const cur = useStream.getState();
    const next = { fresh: cur.fresh, runWho: cur.runWho, ...patch };
    if (tradeOf(next.fresh, next.runWho).mode !== tradeOf(cur.fresh, cur.runWho).mode) {
      player.reset();
      set(next);
      player.play();
    } else set(next);
  };
  const showMe = () => {
    [0, 3, 5, 7].forEach((f, i) => schedule(() => apply({ fresh: f }), i * 1800));
  };
  return (
    <>
      <MiniOverlay label="Compute up per day · modelled" value={fmtHours(trade.clusterHours)} />
      <ControlsOverlay>
        <Slider label="Freshness target" value={fresh} min={0} max={FRESH.length - 1} step={1} onChange={(v) => apply({ fresh: v })} format={(v) => fmtFresh(FRESH[v])} />
        <ControlSegmented<RunWho>
          label="Run as"
          value={runWho}
          onChange={(v) => apply({ runWho: v })}
          options={[
            { value: "fit", label: "Best fit" },
            { value: "always", label: "Always-on" },
          ]}
        />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { fresh, trade } = useTrade();
  const facts: Fact[] = [
    { id: "target", label: "Freshness target", value: fmtFresh(FRESH[fresh]), sub: trade.mode === "always-on" ? "an always-on stream" : "a scheduled availableNow run" },
    { id: "wait", label: "Average wait · modelled", value: fmtDur(trade.avgLatencySec), sub: `worst ${fmtDur(trade.worstLatencySec)}`, better: "lower" },
    { id: "hours", label: "Compute up per day · modelled", value: fmtHours(trade.clusterHours), sub: "of 24 h", better: "lower" },
    { id: "rel", label: "Compute vs always-on · modelled", value: fmtPct(trade.costRel), sub: "invented constants, no price", better: "lower" },
  ];
  const log = useTimedLog("s6", [
    { at: 1, line: `● Target ${fmtFresh(FRESH[fresh])}: ${trade.mode === "always-on" ? "a stream that never stops" : "a run that drains and stops"} (modelled)` },
    { at: 900, line: trade.mode === "scheduled" ? `● ${Math.round(trade.runs)} run${trade.runs >= 1.5 ? "s" : ""} a day, each up for ${fmtDur(trade.busySec)}` : "● The gate keeps releasing trays all day" },
    { at: 1800, line: `✓ Compute up ${fmtHours(trade.clusterHours)} of 24 h · average wait ${fmtDur(trade.avgLatencySec)} (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={6} facts={facts} log={log} />;
}

export const step6: StepDef = {
  station: ST,
  zone: "Trade-off",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "dial", label: "The dial", at: 0 },
      { id: "run", label: "Run", at: LEAD },
      { id: "cost", label: "Cost", at: 6000 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["conveyor-belt", "trigger-gate", "batch-tray"]), context: [] },
  realNames: REAL_NAMES[6],
};
