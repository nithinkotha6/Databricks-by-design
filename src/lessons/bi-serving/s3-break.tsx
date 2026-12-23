"use client";

import { useSim, usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { QueueLane, ReportScreen, useStateAt, type SizeId } from "../service-counter";
import type { StepDef } from "../types";
import { dbuPerHour, fmtGB, fmtTime, pct, queuePicture, SIZE_CHOICES, SIZE_LABEL } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Served, Tokens, useClimb, useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, SCREEN } from "./world";

/* Step 3 · Break it — DirectQuery straight onto the raw 2 TB fact table: three page views of 30 queries each; the queue, the load and the page time are MODELLED (BI_MODEL, illustrative). */

const ST = BI_ST;
const VISUALS = 30;
const T = { view1: 500, view2: 2300, view3: 4100, end: 6600, done: 7200 } as const;

function Scene() {
  const { res, cfg } = useStepCfg(3);
  const target = queuePicture(res, VISUALS * 2);
  const climb = useClimb(T.view1 + 900, T.end - 300, 12);
  const waiting = Math.round(target * climb);
  const screen = useStateAt([[T.view1, "loading"], [T.view1 + 1500, res.verdict === "overloaded" ? "waiting" : "current"]] as const, "current");
  const started = usePassed([T.view1]) > 0;
  const items: PlateItem[] = [
    { id: "fact", at: AT.fact, dx: -10, dy: 70, ring: "var(--warning-text)", factory: ["EVERY QUERY SCANS THE RAW TABLE", `ABOUT ${fmtGB(res.scanGBPerQuery).toUpperCase()} (MODELLED)`], technical: ["No pre-aggregation, no skipping", `${fmtGB(res.scanGBPerQuery)} read per query (modelled)`] },
    ...(started ? [{ id: "screen", at: AT.screen, dx: 70, dy: 70, ring: res.verdict === "overloaded" ? "var(--warning-text)" : undefined, factory: ["PAGE TIME", `${fmtTime(res.pageSec).toUpperCase()} (MODELLED)`], technical: ["Page load", `${fmtTime(res.pageSec)} (modelled)`] } satisfies PlateItem] : []),
    ...(waiting > 0 ? [{ id: "queue", at: AT.queue, dx: 130, dy: 15, ring: waiting > 8 ? "var(--warning-text)" : undefined, factory: [`LOAD ${pct(res.load).toUpperCase()}`, waiting > 8 ? "THE QUEUE IS LONG" : "QUERIES WAIT"], technical: [`Warehouse load ${pct(res.load)} (modelled)`, `${cfg.size}, 1 cluster`] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={screen} docked={1} />
        {started && (
          <>
            <Tokens tag="a" count={VISUALS} t0={T.view1} gap={45} />
            <Tokens tag="b" count={VISUALS} t0={T.view2} gap={45} />
            <Tokens tag="c" count={VISUALS} t0={T.view3} gap={45} />
            <Served count={4} t0={T.view1 + 1500} gap={500} />
          </>
        )}
        <QueueLane count={waiting} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { res } = useStepCfg(3);
  const size = useBi((s) => s.size3);
  const views = useBi((s) => s.views3);
  const set = useBi((s) => s.set);
  const again = (patch: { size3?: SizeId; views3?: number }) => {
    player.reset();
    set(patch);
    player.play();
  };
  const showMe = () => {
    again({ size3: "Medium" });
    schedule(() => again({ size3: "4X-Large" }), 7400);
  };
  return (
    <>
      <MiniOverlay label="Page time · modelled" value={fmtTime(res.pageSec)} />
      <ControlsOverlay>
        <ControlSegmented<SizeId> label="Warehouse size" value={size} onChange={(v) => again({ size3: v })} options={SIZE_CHOICES.map((v) => ({ value: v, label: SIZE_LABEL[v] }))} />
        <Slider label="Page views a minute" value={views} min={1} max={12} step={1} onChange={(v) => set({ views3: v })} format={(v) => String(v)} />
        <ControlButton onClick={() => again({})}>Open the page again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { res, cfg } = useStepCfg(3);
  const target = queuePicture(res, VISUALS * 2);
  const facts: Fact[] = [
    { id: "page", label: "Page time · modelled", value: fmtTime(res.pageSec), sub: res.verdict === "overloaded" ? "the queue never drains" : res.verdict === "slow" ? "slow but it drains" : "fast", better: "lower" },
    { id: "load", label: "Warehouse load · modelled", value: pct(res.load), sub: "over 100% the queue grows", better: "lower" },
    { id: "queue", label: "Queued queries · modelled", value: target, sub: `${cfg.size}, ${cfg.pageViewsPerMin} page views a minute`, better: "lower" },
    { id: "dbu", label: "Warehouse rate · modelled", value: `${dbuPerHour(cfg.size)} DBU/h`, sub: "bigger is not cheaper", better: "lower" },
  ];
  const log = useTimedLog("s3", [
    { at: T.view1, line: PANELS[3].log[0] },
    { at: T.view1 + 1500, line: PANELS[3].log[1] },
    { at: res.verdict === "overloaded" ? T.end - 600 : undefined, line: PANELS[3].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Raw fact table",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "view1", label: "First page view", at: T.view1 },
      { id: "view3", label: "Third page view", at: T.view3 },
      { id: "queue", label: "The queue", at: T.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["report-screen", "queue-lane", "table-bay", "power-meter"]), context: [] },
  realNames: REAL_NAMES[3],
};
