"use client";

import { useSim, usePassed } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Mover, QueueLane, ReportScreen, usePassedEach, useStateAt, type BiMode } from "../service-counter";
import type { StepDef } from "../types";
import { BUSINESS_HOURS, EVERY_MIN, fmtAge, fmtDbu, fmtEvery, fmtTime, tradeOf } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Served, Tokens, useDock } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, importLane, SCREEN } from "./world";

/* Step 7 · Trade-off — storage mode, a dedicated or shared warehouse and the refresh schedule against freshness, DBU a day and waiting behind other work. All MODELLED (invented constants). */

const ST = BI_ST;
const VISUALS = 30;
const DQ = { click: 500, end: 4400, done: 5200 } as const;
const IM = { refresh: 500, dock: 1600, undock: 3200, click: 4000, done: 5200 } as const;
type Wh = "shared" | "dedicated";

function useTrade() {
  const mode = useBi((s) => s.mode7);
  const ded = useBi((s) => s.ded7);
  const every = useBi((s) => s.every7);
  return { mode, ded, every, trade: tradeOf(mode, ded, every) };
}

function Scene() {
  const { mode, ded, every, trade } = useTrade();
  const dq = mode === "directquery";
  const dock = useDock(!dq, [IM.refresh, IM.dock, IM.undock, IM.undock + 800]);
  const [clicked, drawn] = usePassedEach([dq ? DQ.click : IM.click, dq ? DQ.end : IM.click + 500]);
  const screen = useStateAt(dq ? ([[DQ.click, "loading"], [DQ.end, "current"]] as const) : ([[IM.click, "loading"], [IM.click + 500, "current"]] as const), "current");
  const others = ded ? 0 : 5;
  const items: PlateItem[] = [
    { id: "wh", at: AT.counter, dx: 120, dy: -30, ring: ded ? "var(--success-text)" : "var(--warning-text)", factory: ded ? ["BI WAREHOUSE", "ONLY POWER BI USES IT"] : ["SHARED WAREHOUSE", "ETL AND AD HOC WAIT IN THE SAME QUEUE"], technical: ded ? ["Dedicated SQL warehouse", "BI queries only"] : ["Shared SQL warehouse", "BI waits behind other work"] },
    ...(clicked ? [{ id: "screen", at: AT.screen, dx: 70, dy: 70, factory: [`NUMBERS ${fmtAge(trade.ageMin).toUpperCase()} OLD`, `PAGE ${fmtTime(trade.res.pageSec).toUpperCase()} (MODELLED)`], technical: [`Average age ${fmtAge(trade.ageMin)} (modelled)`, `Page time ${fmtTime(trade.res.pageSec)} (modelled)`] } satisfies PlateItem] : []),
    { id: "mode", at: AT.mv, dx: -90, dy: 70, factory: dq ? ["DIRECTQUERY: THE WAREHOUSE", "ANSWERS EVERY CLICK"] : [`IMPORT: A COPY EVERY ${fmtEvery(EVERY_MIN[every]).toUpperCase()}`, "THE WAREHOUSE WORKS AT REFRESH"], technical: dq ? ["DirectQuery", "warehouse awake while people look"] : [`Import, refresh every ${fmtEvery(EVERY_MIN[every])}`, "warehouse works at refresh"] },
  ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={screen} docked={dock} />
        {dq ? (
          <>
            <Tokens key={`t${ded}`} count={VISUALS} t0={DQ.click} gap={60} />
            <Served key={`s${ded}`} count={4} t0={DQ.click + 1700} gap={400} />
          </>
        ) : (
          <Mover key="copy" path={importLane()} t0={IM.dock} t1={IM.undock - 200} showAfter={false}>
            <Crate c={0} r={0} layer="gold" size={0.6} slip={false} />
          </Mover>
        )}
        <QueueLane count={others + (dq && !drawn ? 3 : 0)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { mode, ded, every, trade } = useTrade();
  const set = useBi((s) => s.set);
  const restart = (patch: { mode7?: BiMode; ded7?: boolean }) => {
    player.reset();
    set(patch);
    player.play();
  };
  const showMe = () => {
    restart({ mode7: "directquery", ded7: false });
    schedule(() => restart({ ded7: true }), 5600);
    schedule(() => restart({ mode7: "import" }), 11200);
  };
  return (
    <>
      <MiniOverlay label="Warehouse DBU a day · modelled" value={fmtDbu(trade.dbuDay)} />
      <ControlsOverlay>
        <ControlSegmented<BiMode> label="Storage mode" value={mode} onChange={(v) => restart({ mode7: v })} options={[{ value: "directquery", label: "DirectQuery" }, { value: "import", label: "Import" }]} />
        <ControlSegmented<Wh> label="Warehouse" value={ded ? "dedicated" : "shared"} onChange={(v) => restart({ ded7: v === "dedicated" })} options={[{ value: "shared", label: "Shared" }, { value: "dedicated", label: "Dedicated" }]} />
        <Slider label="Import refresh every" value={every} min={0} max={EVERY_MIN.length - 1} step={1} onChange={(v) => set({ every7: v })} format={(v) => fmtEvery(EVERY_MIN[v])} disabled={mode === "directquery"} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { mode, ded, every, trade } = useTrade();
  const dq = mode === "directquery";
  const drawn = usePassed([dq ? DQ.end : IM.click + 500]) > 0;
  const facts: Fact[] = [
    { id: "age", label: "Age of the numbers · modelled", value: `about ${fmtAge(trade.ageMin)}`, sub: dq ? "the gold view's lag behind a pipeline run" : `half the ${fmtEvery(EVERY_MIN[every])} refresh gap, plus the view's lag`, better: "lower" },
    { id: "cost", label: "Warehouse DBU a day · modelled", value: fmtDbu(trade.dbuDay), sub: dq ? (ded ? `awake ${BUSINESS_HOURS} h a day` : `your share of ${BUSINESS_HOURS} h on a warehouse that is awake anyway`) : ded ? `awake ${trade.awakeH.toFixed(1)} h a day for refreshes and auto-stop` : "refresh work on a warehouse that is awake anyway", better: "lower" },
    { id: "page", label: "Page time · modelled", value: drawn ? fmtTime(trade.res.pageSec) : "…", sub: dq ? "gold view, clustered, result cache on" : "answered inside Power BI", better: "lower" },
    { id: "wait", label: "Waits behind other work", value: ded ? "No" : "Yes", sub: ded ? "a warehouse of its own" : "ETL and ad hoc queries share the queue", better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: `● ${dq ? "DirectQuery" : `Import, refresh every ${fmtEvery(EVERY_MIN[every])}`} on a ${ded ? "dedicated" : "shared"} warehouse (modelled)` },
    { at: dq ? DQ.click + 900 : IM.refresh + 700, line: dq ? "● The page's queries go to the warehouse" : "● The refresh copies the view into Power BI" },
    { at: dq ? DQ.end : IM.click + 500, line: `✓ ${fmtDbu(trade.dbuDay)} DBU a day · numbers about ${fmtAge(trade.ageMin)} old (modelled)` },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Freshness, cost",
  script: {
    duration: DQ.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "start", label: "Click or refresh", at: DQ.click },
      { id: "done", label: "Page drawn", at: DQ.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["service-counter", "queue-lane", "display-case", "power-meter"]), context: [] },
  realNames: REAL_NAMES[7],
};
