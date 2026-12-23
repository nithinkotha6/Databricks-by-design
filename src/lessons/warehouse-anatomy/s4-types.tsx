"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { CLASSIC_START_MIN, Mover, QueryToken, STATIONS, TypeBay, WAREHOUSE_TYPES, typeBayOf, typeCounterOf, useStateAt, type WarehouseType } from "../service-counter";
import { PANELS, REAL_NAMES } from "./panels";
import { fmtMin } from "./model";
import { useWa, type Lens } from "./store";
import { Card, useBetween, useModelMin, useRestart } from "./stage";

/* Step 4 · Mechanism: classic vs pro vs serverless. Three stopped counters get a first query: two start machines in your subscription, one hands out warm capacity. */

const ST = STATIONS.types;
const TYPES: readonly WarehouseType[] = ["classic", "pro", "serverless"];
const PACE = 1300;
const SEND = 900;
const SLOW = SEND + CLASSIC_START_MIN * PACE;
const FAST = SEND + 150;
const T = { end: SLOW + 2600 } as const;

const LENSES: ReadonlyArray<{ value: Lens; label: string }> = [
  { value: "where", label: "Where" },
  { value: "start", label: "Start-up" },
  { value: "features", label: "Features" },
];

const PLATES: Record<Lens, Record<WarehouseType, { factory: string[]; technical: string[] }>> = {
  where: {
    classic: { factory: ["YOUR AZURE", "SUBSCRIPTION"], technical: ["Compute layer:", "your Azure subscription"] },
    pro: { factory: ["YOUR AZURE", "SUBSCRIPTION"], technical: ["Compute layer:", "your Azure subscription"] },
    serverless: { factory: ["DATABRICKS-MANAGED", "WARM CAPACITY"], technical: ["Compute layer:", "your Databricks account"] },
  },
  start: {
    classic: { factory: ["SEVERAL MINUTES", "MODELLED: 4 MIN"], technical: ["typically about 4 min", "bar is modelled"] },
    pro: { factory: ["SEVERAL MINUTES", "MODELLED: 4 MIN"], technical: ["typically about 4 min", "bar is modelled"] },
    serverless: { factory: ["A FEW SECONDS", "MODELLED: 4 SEC"], technical: ["typically 2 to 6 sec", "bar is modelled"] },
  },
  features: {
    classic: { factory: ["PHOTON ONLY"], technical: ["Photon", "no Predictive IO, no IWM"] },
    pro: { factory: ["PHOTON + PREDICTIVE IO"], technical: ["Photon, Predictive IO", "no IWM"] },
    serverless: { factory: ["PHOTON + PREDICTIVE IO", "+ SMART QUEUE (IWM)"], technical: ["Photon, Predictive IO", "Intelligent Workload Mgmt"] },
  },
};

const GLYPH: Record<WarehouseType, string> = { classic: "Classic", pro: "Pro", serverless: "Serverless" };

function useBoots() {
  const slow = useBetween(SEND, SLOW);
  const fast = useBetween(SEND, FAST);
  const slowState = useStateAt<"stopped" | "starting" | "running">([[SEND, "starting"], [SLOW, "running"]], "stopped");
  const fastState = useStateAt<"stopped" | "starting" | "running">([[SEND, "starting"], [FAST, "running"]], "stopped");
  return { slow, fast, slowState, fastState };
}

function Scene() {
  const lens = useWa((s) => s.lens);
  const { slow, fast, slowState, fastState } = useBoots();
  const min = useModelMin(SEND, PACE, 0.25);
  const items: PlateItem[] = TYPES.map((t, i) => {
    const c = typeCounterOf(i);
    const p = PLATES[lens][t];
    return { id: `${lens}-${t}`, at: [(c.c0 + c.c1) / 2, c.r0 + 1.6, 2.6], dx: -70, dy: i === 1 ? -88 : -62, factory: p.factory, technical: p.technical, ring: t === "serverless" ? "var(--info-fill)" : undefined };
  });
  return (
    <>
      <World>
        <TypeBay type="classic" state={slowState} boot={slow} />
        <TypeBay type="pro" state={slowState} boot={slow} />
        <TypeBay type="serverless" state={fastState} boot={fast} />
        {TYPES.map((t, i) => {
          const b = typeBayOf(i);
          const cx = (b.c0 + b.c1) / 2;
          return (
            <Mover key={t} path={[[cx, b.r1 + 1.4, 0.5], [cx, typeCounterOf(i).r1 + 0.8, 0.5]]} t0={SEND - 500} t1={SEND} showAfter={false}>
              <QueryToken />
            </Mover>
          );
        })}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Card
          x={50}
          y={640}
          w={330}
          title="FIRST QUERY · START-UP · MODELLED"
          rows={[
            ["Classic and pro", slowState === "running" ? `ready after ${CLASSIC_START_MIN} min` : slowState === "starting" ? `starting: ${fmtMin(min)}` : "stopped"],
            ["Serverless", fastState === "running" ? `ready after ${WAREHOUSE_TYPES.serverless.startupSec} s` : fastState === "starting" ? "starting" : "stopped"],
          ]}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const lens = useWa((s) => s.lens);
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ lens: "where" });
    schedule(() => set({ lens: "start" }), 2500);
    schedule(() => set({ lens: "features" }), 5000);
  };
  return (
    <>
      <MiniOverlay label="Serverless start-up" value={`${WAREHOUSE_TYPES.serverless.startupSec} s modelled`} />
      <ControlsOverlay>
        <ControlSegmented<Lens> label="Compare" value={lens} onChange={(v) => set({ lens: v })} options={LENSES.map((l) => ({ value: l.value, label: l.label }))} />
        <ControlButton onClick={() => restart({ lens })}>Send a first query</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const lens = useWa((s) => s.lens);
  const facts: Fact[] = [
    { id: "where", label: "Compute runs in", value: lens === "where" ? "Subscription or Databricks" : "Classic, pro: your subscription", sub: "serverless: managed by Databricks" },
    { id: "start", label: "Start-up (docs: typical)", value: "About 4 min vs 2 to 6 s", sub: "classic and pro vs serverless; the bars are modelled" },
    { id: "features", label: "Features beyond Photon", value: "Predictive IO, IWM", sub: "pro: Predictive IO; serverless: both" },
    { id: "use", label: "Databricks recommends", value: GLYPH.serverless, sub: "when it is available" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog("s4", [
    { at: SEND - 500, line: l[0] },
    { at: SEND, line: l[1] },
    { at: SEND + 400, line: l[2] },
    { at: FAST + 100, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Types",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "send", label: "First query", at: SEND },
      { id: "serverless", label: "Serverless up", at: FAST },
      { id: "classic", label: "Classic, pro up", at: SLOW },
      { id: "end", label: "Done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "counter-window", "standby-pad", "query-token"]), context: [] },
  realNames: REAL_NAMES[4],
};
