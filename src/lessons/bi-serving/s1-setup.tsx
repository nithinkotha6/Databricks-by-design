"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { QueueLane, ReportScreen, useStateAt } from "../service-counter";
import type { StepDef } from "../types";
import { FACT, fmtGB, VISUAL_CHOICES } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Served, Tokens, useClimb, useCount, useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, SCREEN } from "./world";

/* Step 1 · Setup — a Power BI page loads: one query token per visual leaves the report screen, queues at the counter and is served by the clerks. MODELLED counts; the 30 visuals are illustrative. */

const ST = BI_ST;
const T = { fire: 500, end: 6800 } as const;
const arrivalEnd = (count: number) => T.fire + Math.round(Math.min(160, 3000 / count)) * count + 1300;

function Scene() {
  const visuals = useBi((s) => s.visuals1);
  const gap = Math.round(Math.min(160, 3000 / visuals));
  const peak = Math.round(visuals * 0.6);
  const t1 = arrivalEnd(visuals);
  const up = useClimb(T.fire + 1200, t1, 10);
  const down = useClimb(t1, T.end - 400, 10);
  const waiting = Math.round(peak * (up - down));
  const screen = useStateAt([[T.fire, "loading"], [t1, "current"]] as const, "current");
  const fired = usePassed([T.fire]) > 0;
  const items: PlateItem[] = [
    { id: "screen", at: AT.screen, dx: 70, dy: 70, factory: ["POWER BI PAGE", `${visuals} VISUALS, ONE QUERY EACH`], technical: ["Report page in DirectQuery", `${visuals} visuals = ${visuals} SELECT statements`] },
    ...(waiting > 0 ? [{ id: "queue", at: AT.queue, dx: 130, dy: 15, factory: ["QUERIES WAITING AT THE COUNTER"], technical: ["Queued on the warehouse", "illustrative picture"] } satisfies PlateItem] : []),
    { id: "fact", at: AT.fact, dx: -10, dy: 70, factory: ["ONE FACT TABLE", "ABOUT 2 TB (ILLUSTRATIVE)"], technical: [FACT, "illustrative: not 2 TB in real life"] },
  ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={screen} docked={1} />
        {fired && <Tokens key={visuals} count={visuals} t0={T.fire} gap={gap} />}
        {fired && <Served key={`s${visuals}`} count={Math.min(6, visuals)} t0={T.fire + 2200} />}
        <QueueLane count={waiting} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const visuals = useBi((s) => s.visuals1);
  const set = useBi((s) => s.set);
  const count = useCount(T.fire, arrivalEnd(visuals), 0, visuals, (n) => String(n));
  const again = (v: number) => {
    player.reset();
    set({ visuals1: v });
    player.play();
  };
  const showMe = () => {
    [10, 60, 30].forEach((v, i) => schedule(() => again(v), i * 5200));
  };
  return (
    <>
      <MiniOverlay label="Queries per load · illustrative" value={count} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Visuals on the page" value={String(visuals)} onChange={(v) => again(Number(v))} options={VISUAL_CHOICES.map((v) => ({ value: String(v), label: String(v) }))} />
        <ControlButton onClick={() => again(visuals)}>Load the page again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const visuals = useBi((s) => s.visuals1);
  const { res, cfg } = useStepCfg(1);
  const done = usePassed([arrivalEnd(visuals)]) > 0;
  const facts: Fact[] = [
    { id: "visuals", label: "Visuals on the page", value: visuals, sub: "illustrative: the map's page has about 30" },
    { id: "queries", label: "Queries per page load", value: done ? visuals : "…", sub: "DirectQuery: one SQL statement per visual" },
    { id: "views", label: "Page views a minute", value: cfg.pageViewsPerMin, sub: "illustrative: all users together" },
    { id: "scan", label: "Data one query scans · modelled", value: fmtGB(res.scanGBPerQuery), sub: `the raw fact table, about ${cfg.factTB} TB`, better: "lower" },
  ];
  const log = useTimedLog("s1", [
    { at: T.fire, line: PANELS[1].log[0] },
    { at: T.fire + 1800, line: PANELS[1].log[1] },
    { at: arrivalEnd(visuals), line: PANELS[1].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "Report page",
  script: {
    duration: 7200,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Page ready", at: 0 },
      { id: "load", label: "Page load", at: T.fire },
      { id: "served", label: "Served", at: 4500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["report-screen", "query-token", "queue-lane", "service-counter"]), context: [] },
  realNames: REAL_NAMES[1],
};
