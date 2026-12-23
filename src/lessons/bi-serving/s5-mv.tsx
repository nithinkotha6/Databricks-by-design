"use client";

import { useSim, usePassed } from "@/sim/context";
import { Crate } from "@/sim/primitives/objects";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { BI_MODEL, Mover, QueueLane, ReportScreen, useStateAt, type BiSource } from "../service-counter";
import type { StepDef } from "../types";
import { fmtAge, fmtGB, fmtTime, FACT, MV, pct, queuePicture } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Served, Tokens, useClimb, useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, scanLane, SCREEN } from "./world";

/* Step 5 · Fix it — switch the visuals from the raw fact table to the gold materialized view (the 09.02 display case): the data per query, the page time and the load are MODELLED. */

const ST = BI_ST;
const VISUALS = 30;
const T = { load: 500, scan: 1700, end: 5600, done: 6400 } as const;

function Scene() {
  const src = useBi((s) => s.src5);
  const { res } = useStepCfg(5);
  const raw = src === "raw-fact";
  const target = queuePicture(res, VISUALS * 2);
  const climb = useClimb(T.load + 900, T.end - 300, 10);
  const waiting = Math.round(target * climb);
  const screen = useStateAt([[T.load, "loading"], [T.end, res.verdict === "overloaded" ? "waiting" : "current"]] as const, "current");
  const loaded = usePassed([T.load]) > 0;
  const crates = raw ? 6 : 2;
  const items: PlateItem[] = [
    raw
      ? { id: "src", at: AT.fact, dx: -10, dy: 70, ring: "var(--warning-text)", factory: ["RAW FACT TABLE", `${fmtGB(res.scanGBPerQuery).toUpperCase()} PER QUERY (MODELLED)`], technical: [FACT, `${fmtGB(res.scanGBPerQuery)} read per query (modelled)`] }
      : { id: "src", at: AT.mv, dx: -90, dy: 70, ring: "var(--success-text)", factory: ["GOLD VIEW: TOTALS BY DAY AND REGION", `${fmtGB(res.scanGBPerQuery).toUpperCase()} PER QUERY (MODELLED)`], technical: [MV, `${fmtGB(res.scanGBPerQuery)} read per query (modelled)`] },
    ...(loaded ? [{ id: "screen", at: AT.screen, dx: 70, dy: 70, factory: ["PAGE TIME", `${fmtTime(res.pageSec).toUpperCase()} (MODELLED)`], technical: ["Page load", `${fmtTime(res.pageSec)} (modelled)`] } satisfies PlateItem] : []),
    ...(waiting > 0 ? [{ id: "queue", at: AT.queue, dx: 130, dy: 15, factory: [`LOAD ${pct(res.load).toUpperCase()}`, "MODELLED"], technical: [`Warehouse load ${pct(res.load)}`, "modelled"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={screen} docked={1} />
        {loaded && (
          <>
            <Tokens key={`t${src}`} count={VISUALS} t0={T.load} gap={45} />
            <Served key={`s${src}`} count={4} t0={T.load + 1500} gap={500} />
            {Array.from({ length: crates }, (_, i) => (
              <Mover key={`c${src}${i}`} path={scanLane(src)} t0={T.scan + i * 450} t1={T.scan + i * 450 + 1500} showAfter={false}>
                <Crate c={0} r={0} layer="gold" size={raw ? 0.9 : 0.4} slip={raw} />
              </Mover>
            ))}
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
  const src = useBi((s) => s.src5);
  const set = useBi((s) => s.set);
  const { res } = useStepCfg(5);
  const go = (s: BiSource) => {
    player.reset();
    set({ src5: s });
    player.play();
  };
  const showMe = () => {
    go("raw-fact");
    schedule(() => go("gold-mv"), 6800);
  };
  return (
    <>
      <MiniOverlay label="Data per query · modelled" value={fmtGB(res.scanGBPerQuery)} />
      <ControlsOverlay>
        <ControlSegmented<BiSource> label="Visuals read from" value={src} onChange={go} options={[{ value: "raw-fact", label: "Raw fact" }, { value: "gold-mv", label: "Gold view" }]} />
        <ControlButton onClick={() => go(src)}>Load the page again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const src = useBi((s) => s.src5);
  const { res } = useStepCfg(5);
  const raw = src === "raw-fact";
  const facts: Fact[] = [
    { id: "source", label: "Visuals read from", value: raw ? "Raw fact table" : "Gold materialized view", sub: raw ? FACT : MV },
    { id: "scan", label: "Data per query · modelled", value: fmtGB(res.scanGBPerQuery), sub: `${VISUALS} queries per page view`, better: "lower" },
    { id: "page", label: "Page time · modelled", value: fmtTime(res.pageSec), sub: res.verdict === "overloaded" ? "the queue never drains" : "the queue drains", better: "lower" },
    { id: "age", label: "Age of the numbers · modelled", value: raw ? "Live" : `about ${fmtAge(BI_MODEL.mvLagMin)}`, sub: raw ? "as fresh as the table" : "behind the pipeline run, until the next refresh" },
  ];
  const log = useTimedLog("s5", [
    { at: T.load, line: PANELS[5].log[0] },
    { at: T.scan, line: raw ? "▲ Every query scans the raw fact table" : "● The queries read the small gold view" },
    { at: T.end, line: raw ? "✕ The queue is long (modelled)" : PANELS[5].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Gold view",
  script: {
    duration: T.done,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "load", label: "Page load", at: T.load },
      { id: "scan", label: "Data read", at: T.scan },
      { id: "done", label: "Page drawn", at: T.end },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["display-case", "table-bay", "report-screen", "queue-lane"]), context: [] },
  realNames: REAL_NAMES[5],
};
