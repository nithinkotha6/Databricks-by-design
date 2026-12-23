"use client";

import { useSim, usePassed } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Mover, QueueLane, ReportScreen, usePassedEach, useStateAt, type BiMode } from "../service-counter";
import type { StepDef } from "../types";
import { fmtAge, fmtGB, fmtTime } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Served, Tokens, useClimb, useCount, useDock, useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, importLane, SCREEN } from "./world";

/* Step 2 · Mechanism — DirectQuery: a slicer click sends a round of queries to the warehouse. Import: a scheduled refresh copies the data into Power BI once and the click is answered there. */

const ST = BI_ST;
const VISUALS = 30;
const DQ = { click: 500, send: 900, end: 6400, done: 7000 } as const;
const IM = { refresh: 500, dock: 1700, copy0: 1700, copy1: 3100, undock: 3900, click: 4600, done: 7000 } as const;

function Scene() {
  const mode = useBi((s) => s.mode2);
  const dock = useDock(mode === "import", [IM.refresh, IM.dock, IM.undock, IM.undock + 800]);
  const dq = mode === "directquery";
  const up = useClimb(DQ.send + 1000, DQ.send + 3300, 8);
  const down = useClimb(DQ.send + 3300, DQ.end, 8);
  const waiting = dq ? Math.round(18 * (up - down)) : 0;
  const screen = useStateAt(dq ? ([[DQ.click, "loading"], [DQ.end, "current"]] as const) : ([[IM.click, "loading"], [IM.click + 500, "current"]] as const), "current");
  const clicked = usePassed([dq ? DQ.click : IM.click]) > 0;
  const [started, undocked] = usePassedEach([IM.refresh, IM.undock]);
  const refreshing = !dq && started && !undocked;
  const items: PlateItem[] = dq
    ? [
        ...(clicked ? [{ id: "click", at: AT.screen, dx: 70, dy: 70, ring: "var(--info-text)", factory: ["SLICER CLICK", `${VISUALS} QUERIES GO TO THE WAREHOUSE`], technical: ["DirectQuery", `${VISUALS} SELECT statements per click`] } satisfies PlateItem] : []),
      ]
    : [
        ...(refreshing ? [{ id: "refresh", at: AT.screen, dx: 70, dy: 70, ring: "var(--info-text)", factory: ["SCHEDULED REFRESH", "ONE COPY INTO POWER BI"], technical: ["Import refresh", "the connector docks, copies, undocks"] } satisfies PlateItem] : []),
        ...(clicked ? [{ id: "click", at: AT.screen, dx: 70, dy: 70, ring: "var(--success-text)", factory: ["SLICER CLICK", "0 QUERIES: POWER BI HAS THE DATA"], technical: ["Import", "answered from the imported model"] } satisfies PlateItem] : []),
      ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={screen} docked={dock} />
        {dq && (
          <>
            <Tokens key="dq" count={VISUALS} t0={DQ.send} gap={100} />
            <Served key="sv" count={6} t0={DQ.send + 2200} />
            <QueueLane count={waiting} />
          </>
        )}
        {!dq && (
          <Mover key="copy" path={importLane()} t0={IM.copy0} t1={IM.copy1} showAfter={false}>
            <Crate c={0} r={0} layer="gold" size={1.1} />
          </Mover>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const mode = useBi((s) => s.mode2);
  const set = useBi((s) => s.set);
  const dq = mode === "directquery";
  const sent = useCount(DQ.send, DQ.send + 3000, 0, VISUALS, (n) => String(n));
  const restart = (m: BiMode) => {
    player.reset();
    set({ mode2: m });
    player.play();
  };
  const showMe = () => {
    restart("import");
    schedule(() => restart("directquery"), 7400);
  };
  return (
    <>
      <MiniOverlay label={dq ? "Queries this click · modelled" : "Queries this click"} value={dq ? sent : "0"} />
      <ControlsOverlay>
        <ControlSegmented<BiMode> label="Storage mode" value={mode} onChange={restart} options={[{ value: "directquery", label: "DirectQuery" }, { value: "import", label: "Import" }]} />
        <ControlButton onClick={() => restart(mode)}>Click a slicer</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const mode = useBi((s) => s.mode2);
  const { res, cfg } = useStepCfg(2);
  const dq = mode === "directquery";
  const done = usePassed([dq ? DQ.end : IM.click + 500]) > 0;
  const facts: Fact[] = [
    { id: "mode", label: "Storage mode", value: dq ? "DirectQuery" : "Import", sub: dq ? "the data stays in Databricks" : "a copy lives in Power BI" },
    { id: "where", label: "Where the work happens", value: dq ? "Warehouse, every click" : "Warehouse, at refresh", sub: dq ? "each visual asks again" : "Power BI answers the clicks" },
    { id: "queries", label: "Queries per slicer click", value: done ? res.queriesPerView : "…", sub: dq ? "one per visual (illustrative: 30)" : "none after the refresh", better: "lower" },
    dq
      ? { id: "age", label: "Age of the numbers", value: "Live", sub: "as fresh as the table" }
      : { id: "age", label: "Age of the numbers · modelled", value: `up to ${fmtAge(cfg.refreshEveryMin)}`, sub: `refresh scans ${fmtGB(res.refreshScanGB)}, about ${fmtTime(res.refreshSec)} on this warehouse` },
  ];
  const log = useTimedLog("s2", dq ? [{ at: DQ.click, line: PANELS[2].log[0] }, { at: DQ.send + 400, line: PANELS[2].log[1] }, { at: DQ.end, line: "✓ 30 queries answered: every click pays again" }] : [{ at: IM.refresh, line: "● Scheduled refresh: the connector docks and copies the data once" }, { at: IM.click, line: PANELS[2].log[0] }, { at: IM.click + 500, line: PANELS[2].log[2] }]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Storage mode",
  script: {
    duration: DQ.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "start", label: "Click or refresh", at: DQ.click },
      { id: "done", label: "Answered", at: DQ.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["report-screen", "query-token", "service-counter", "crate"]), context: [] },
  realNames: REAL_NAMES[2],
};
