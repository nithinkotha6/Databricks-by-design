"use client";

import { useSim, usePassed } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { Mover, refreshWork, usePassedEach, type CaseState } from "../pipeline-line";
import type { StepDef } from "../types";
import { LEFT, RIGHT, ShapeCard, WorkCard } from "./cards";
import { CHANGED_ROWS, fmtRows, refreshOf, SHAPES, TABLE_ROWS } from "./data";
import { Live, OrderSlip } from "./lot";
import { PANELS, REAL_NAMES } from "./panels";
import { useSt } from "./store";
import { AT, ST, slipPath } from "./world";

/* Step 5 · Mechanism — one refresh of the view, by query shape and compute: the badge from the docs' support table, the work MODELLED (1,000 rows, 40 changed). */

const T = { start: 400, gap: 300, dur: 1100, done: 3000, end: 4400 } as const;
type Compute = "serverless" | "classic";

function useRefresh() {
  const shape = useSt((s) => s.shape);
  const serverless = useSt((s) => s.serverless);
  const sh = SHAPES[Math.max(0, Math.min(SHAPES.length - 1, shape))];
  const r = refreshOf(sh.id, { serverless });
  const work = refreshWork(TABLE_ROWS, CHANGED_ROWS, r.badge);
  const reason = serverless ? sh.why : r.reason;
  return { shape, serverless, sh, badge: r.badge, work, reason };
}

/** How many slips ride the belt: a few for the changed rows, many for every row. */
const slips = (badge: "incremental" | "full") => (badge === "incremental" ? 2 : 6);

function Scene() {
  const { sh, badge, work, reason } = useRefresh();
  const n = slips(badge);
  const [started, done] = usePassedEach([T.start, T.done]);
  const caseState: CaseState = done ? "fresh" : started ? "refreshing" : "stale";
  const items: PlateItem[] = [
    { id: "badge", at: AT.badge, dx: 30, dy: 74, ring: badge === "full" ? "var(--warning-text)" : "var(--success-text)", factory: badge === "full" ? ["FULL RECOMPUTE", "EVERY ROW AGAIN"] : ["INCREMENTAL", "ONLY THE CHANGES"], technical: badge === "full" ? ["Full recompute", `${fmtRows(work)} rows`] : ["Incremental refresh", `${fmtRows(work)} rows`] },
  ];
  return (
    <>
      <World>
        <Live caseState={caseState} badge={badge}>
          {Array.from({ length: n }, (_, i) => (
            <Mover key={`${sh.id}-${badge}-${i}`} path={slipPath(1)} t0={T.start + i * T.gap} t1={T.start + i * T.gap + T.dur} showAfter={false}>
              <OrderSlip id={1000 + i + 1} />
            </Mover>
          ))}
        </Live>
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <ShapeCard x={LEFT.x} w={LEFT.w} shape={sh} badge={badge} reason={reason} />
        <WorkCard x={RIGHT.x} w={RIGHT.w} total={TABLE_ROWS} work={work} badge={badge} done={done} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { shape, serverless, work } = useRefresh();
  const set = useSt((s) => s.set);
  const done = usePassed([T.done]) > 0;
  const restart = (patch: { shape?: number; serverless?: boolean }) => {
    player.reset();
    set({ shape, serverless, ...patch });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Rows processed · modelled" value={done ? fmtRows(work) : "—"} />
      <ControlsOverlay>
        <Slider label="Query" value={shape} min={0} max={SHAPES.length - 1} step={1} onChange={(v) => restart({ shape: v })} format={(v) => SHAPES[v].label} />
        <ControlSegmented<Compute> label="Compute" value={serverless ? "serverless" : "classic"} onChange={(v) => restart({ serverless: v === "serverless" })} options={[{ value: "serverless", label: "Serverless" }, { value: "classic", label: "Classic" }]} />
        <ControlButton onClick={() => restart({})}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { sh, serverless, badge, work } = useRefresh();
  const done = usePassed([T.done]) > 0;
  const facts: Fact[] = [
    { id: "query", label: "Query", value: sh.label, sub: "one materialized view definition" },
    { id: "compute", label: "Compute", value: serverless ? "Serverless" : "Classic", sub: serverless ? "can refresh incrementally" : "always a full recompute" },
    { id: "refresh", label: "Refresh", value: badge === "full" ? "Full recompute" : "Incremental", sub: "the result is the same either way" },
    { id: "rows", label: "Rows processed · modelled", value: done ? fmtRows(work) : "—", sub: `of ${fmtRows(TABLE_ROWS)}, ${CHANGED_ROWS} changed (illustrative)`, better: "lower" },
  ];
  return <MigPanel specs={PANELS} n={5} facts={facts} times={[T.start, T.start + T.dur, T.done]} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Refresh",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "start", label: "Refresh", at: T.start },
      { id: "done", label: "Done", at: T.done },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["display-case", "table-bay", "conveyor-belt"]), context: [] },
  realNames: REAL_NAMES[5],
};
