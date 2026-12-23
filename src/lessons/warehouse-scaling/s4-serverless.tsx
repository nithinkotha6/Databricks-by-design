"use client";

import { Card } from "@/components/cards/Card";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { COUNTER_F, queueSlot, windowOf } from "../service-counter";
import { BurstWorld, scaleRows, useBurstFrames } from "./burst";
import { BURST_AT, BURST_END, BURST_MIN, BURST_PACE, FRONT_ST, burstRun, fmtInt } from "./model";
import { BurstChart, useRestart } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling, type Kind } from "./store";

/* Step 4 · Mechanism: serverless Intelligent Workload Management (predict, admit, scale fast) against classic, for the same burst. Only the documented behaviour is described; the speeds are modelled. */

const ST = FRONT_ST;
const MAX = 8;
const OTHER: Record<Kind, Kind> = { classic: "serverless", serverless: "classic" };

function useIwm() {
  const kind = useScaling((s) => s.kind);
  const dashboards = useScaling((s) => s.dashboards4);
  const run = burstRun(dashboards, kind, MAX);
  const other = burstRun(dashboards, OTHER[kind], MAX);
  return { kind, dashboards, run, other, ...useBurstFrames(run) };
}

const firstScaleUp = (r: ReturnType<typeof burstRun>): number | null => {
  const e = r.events.find((x) => x.type === "SCALED_UP" && x.min >= BURST_AT);
  return e ? Math.round((e.min - BURST_AT) * 10) / 10 : null;
};
const fmtMinutes = (m: number | null) => (m === null ? "never" : `${m} min`);

function Scene() {
  const { kind, frame, previous } = useIwm();
  const [qc, qr] = queueSlot(5);
  const w3 = windowOf(3);
  const serverless = kind === "serverless";
  const items: PlateItem[] = [
    { id: "queue", at: [qc, qr, 0.5], dx: 34, dy: 6, ring: frame.queued > 8 ? "var(--warning-text)" : undefined, factory: [`${frame.queued} WAITING`], technical: [`${frame.queued} queued queries`, `oldest waited ${frame.headWaitMin.toFixed(1)} min`] },
    {
      id: "type",
      at: [(COUNTER_F.c0 + COUNTER_F.c1) / 2 + 3, COUNTER_F.r0 + 0.4, COUNTER_F.h],
      dx: 22,
      dy: -34,
      ring: serverless ? "var(--info-fill)" : undefined,
      factory: serverless ? ["SERVERLESS COUNTER", "IWM PREDICTS EACH QUERY, ADMITS IT IF THERE IS ROOM"] : ["CLASSIC COUNTER", "WAITS FOR NEW CLUSTERS TO START"],
      technical: serverless ? ["Serverless SQL warehouse", "Intelligent Workload Management: predict, admit, scale out"] : ["Classic SQL warehouse", "load-based autoscaling, clusters start in your subscription"],
    },
    ...(frame.starting > 0 || (frame.queued > 0 && frame.clusters > 1)
      ? [
          {
            id: "scale",
            at: [(w3.c0 + w3.c1) / 2, w3.r0, 1.9] as const,
            dx: -40,
            dy: -42,
            ring: "var(--warning-text)",
            factory: serverless ? ["MORE WINDOWS IN SECONDS", "FROM WARM CAPACITY (MODELLED)"] : ["EACH NEW WINDOW", "TAKES ABOUT 4 MIN (MODELLED)"],
            technical: serverless ? ["clusters added as waits grow", "speed modelled: the docs give no number"] : ["cluster start about 4 min", "modelled, per the docs' typical start time"],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <BurstWorld frame={frame} previous={previous} type={kind} maxC={MAX} />
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { kind, dashboards, frame } = useIwm();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ kind: "classic", dashboards4: 60 });
    schedule(() => restart({ kind: "serverless", dashboards4: 60 }), 17000);
  };
  return (
    <>
      <MiniOverlay label="Queued now" value={`${frame.queued} queries`} />
      <ControlsOverlay>
        <ControlSegmented<Kind> label="Warehouse type" value={kind} onChange={(v) => restart({ kind: v, dashboards4: dashboards })} options={[{ value: "classic", label: "Classic / pro" }, { value: "serverless", label: "Serverless" }]} />
        <Slider label="Dashboards" value={dashboards} min={20} max={120} step={10} onChange={(v) => restart({ kind, dashboards4: v })} format={(v) => `${v} at once`} />
        <ControlButton onClick={() => restart({ kind, dashboards4: dashboards })}>Refresh the dashboards</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { kind, dashboards, run, other, min, frame } = useIwm();
  const cl = kind === "classic" ? run : other;
  const sv = kind === "serverless" ? run : other;
  const facts: Fact[] = [
    { id: "wait", label: "Longest wait", value: Math.round(run.maxWaitMin * 10) / 10, unit: "min", sub: `classic ${Math.round(cl.maxWaitMin * 10) / 10} min · serverless ${Math.round(sv.maxWaitMin * 10) / 10} min (modelled)`, better: "lower" },
    { id: "peak", label: "Peak queue", value: fmtInt(run.peakQueued), sub: `classic ${fmtInt(cl.peakQueued)} · serverless ${fmtInt(sv.peakQueued)}`, better: "lower" },
    { id: "first", label: "First extra cluster", value: fmtMinutes(firstScaleUp(run)), sub: `after the burst · classic ${fmtMinutes(firstScaleUp(cl))} · serverless ${fmtMinutes(firstScaleUp(sv))}` },
    { id: "now", label: "Clusters serving now", value: frame.clusters, unit: `of ${MAX}`, sub: `${fmtInt(dashboards * 10)} queries in the burst (illustrative)` },
  ];
  const log = useTimedLog("s4", scaleRows(run, `▲ ${dashboards} dashboards refresh: ${fmtInt(dashboards * 10)} queries (illustrative)`));
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      log={log}
      action={
        <Card as="section" aria-label="Queued queries on both warehouse types">
          <h3 className="type-overline text-tone">The same burst, both types</h3>
          <div className="mt-2">
            <BurstChart result={run} now={min} minutes={BURST_MIN} compare={other} compareLabel={`${OTHER[kind]} (the other type)`} />
          </div>
          <p className="mt-2 type-body-s text-text-secondary">Amber is the {kind === "serverless" ? "serverless" : "classic or pro"} queue; the dashed line is the {OTHER[kind] === "serverless" ? "serverless" : "classic or pro"} queue for the same burst. Both are modelled.</p>
        </Card>
      }
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "Serverless",
  script: {
    duration: BURST_END,
    speeds: [1, 2],
    beats: [
      { id: "burst", label: "Burst", at: BURST_AT * BURST_PACE },
      { id: "scale", label: "Scale out", at: 6 * BURST_PACE },
      { id: "down", label: "Scale down", at: 25 * BURST_PACE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["counter-window", "queue-lane", "query-token", "manager-bot"]), context: legendFromDictionary(["service-counter"]) },
  realNames: REAL_NAMES[4],
};
