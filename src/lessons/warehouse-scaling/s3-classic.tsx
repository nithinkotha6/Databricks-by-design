"use client";

import { Card } from "@/components/cards/Card";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { queueSlot, windowOf } from "../service-counter";
import { AutoscaleTable, BurstWorld, scaleRows, useBurstFrames } from "./burst";
import { BURST_AT, BURST_END, BURST_MIN, BURST_PACE, FRONT_ST, addFor, burstRun, fmtInt, waitSoFar } from "./model";
import { BurstChart, useRestart } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling } from "./store";

/* Step 3 · Mechanism: classic and pro autoscaling. Minutes of backlog decide whether 1, 2 or 3 clusters are added (the docs' table); a cluster takes minutes to start (modelled) and the maximum caps growth. */

const ST = FRONT_ST;

function useScale() {
  const dashboards = useScaling((s) => s.dashboards);
  const maxC = useScaling((s) => s.maxC);
  const run = burstRun(dashboards, "classic", maxC);
  return { dashboards, maxC, run, ...useBurstFrames(run) };
}

function Scene() {
  const { maxC, frame, previous } = useScale();
  const add = addFor(frame.loadMin);
  const w2 = windowOf(2);
  const next = windowOf(Math.min(Math.max(frame.clusters, 0), maxC - 1));
  const [qc, qr] = queueSlot(5);
  const items: PlateItem[] = [
    { id: "queue", at: [qc, qr, 0.5], dx: 34, dy: 6, ring: frame.queued > 8 ? "var(--warning-text)" : undefined, factory: [`${frame.queued} WAITING`], technical: [`${frame.queued} queued queries`, `oldest waited ${frame.headWaitMin.toFixed(1)} min`] },
    ...(frame.queued > 0 || frame.starting > 0
      ? [
          {
            id: "load",
            at: [(w2.c0 + w2.c1) / 2, w2.r0, 1.9],
            dx: -90,
            dy: -46,
            ring: "var(--warning-text)",
            factory: [`BACKLOG ABOUT ${Math.round(frame.loadMin)} MIN`, add.text.toUpperCase()],
            technical: [`${Math.round(frame.loadMin)} min of query load (modelled)`, add.band >= 0 ? `docs: ${add.text}` : "below 2 min: nothing added"],
          } satisfies PlateItem,
        ]
      : []),
    ...(frame.starting > 0 && frame.clusters < maxC
      ? [{ id: "start", at: [(next.c0 + next.c1) / 2, next.r1, 0.6] as const, dx: 4, dy: 52, ring: "var(--warning-text)", factory: ["WINDOW OPENING", "ABOUT 4 MIN (MODELLED)"], technical: [`${frame.starting} cluster${frame.starting === 1 ? "" : "s"} starting`, "about 4 min each (modelled)"] } satisfies PlateItem]
      : []),
    ...(frame.clusters >= maxC && frame.queued > 0 ? [{ id: "cap", at: [(windowOf(maxC - 1).c0 + windowOf(maxC - 1).c1) / 2, windowOf(maxC - 1).r0, 1.9] as const, dx: 20, dy: -40, ring: "var(--danger-text)", factory: ["AT THE MAXIMUM", "NO MORE WINDOWS OPEN"], technical: [`max_num_clusters ${maxC} reached`, "queries wait for a free slot"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <BurstWorld frame={frame} previous={previous} type="classic" maxC={maxC} />
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { dashboards, maxC, frame } = useScale();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ dashboards: 90, maxC: 8 });
    schedule(() => restart({ dashboards: 90, maxC: 3 }), 17000);
  };
  return (
    <>
      <MiniOverlay label="Clusters standing" value={`${frame.clusters} of ${maxC}`} />
      <ControlsOverlay>
        <Slider label="Dashboards" value={dashboards} min={20} max={120} step={10} onChange={(v) => restart({ dashboards: v, maxC })} format={(v) => `${v} at once`} />
        <Slider label="Maximum clusters" value={maxC} min={1} max={8} step={1} onChange={(v) => restart({ dashboards, maxC: v })} format={(v) => `${v}`} />
        <ControlButton onClick={() => restart({ dashboards, maxC })}>Refresh the dashboards</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { dashboards, maxC, run, min, frame } = useScale();
  const add = addFor(frame.loadMin);
  const facts: Fact[] = [
    { id: "clusters", label: "Clusters serving", value: frame.clusters, unit: `of ${maxC}`, sub: frame.starting > 0 ? `${frame.starting} starting (about 4 min, modelled)` : "minimum 1, maximum set by you" },
    { id: "load", label: "Backlog estimate", value: Math.round(frame.loadMin), unit: "min", sub: `${add.text} (docs thresholds, modelled load)` },
    { id: "queued", label: "Queued now", value: frame.queued, sub: `peak ${fmtInt(run.peakQueued)} · limit 1,000`, better: "lower" },
    { id: "wait", label: "Longest wait so far", value: Math.round(waitSoFar(run, min) * 10) / 10, unit: "min", sub: `${fmtInt(dashboards * 10)} queries, illustrative`, better: "lower" },
  ];
  const log = useTimedLog("s3", scaleRows(run, `▲ ${dashboards} dashboards refresh: ${fmtInt(dashboards * 10)} queries (illustrative)`));
  return (
    <MigPanel
      specs={PANELS}
      n={3}
      facts={facts}
      log={log}
      action={
        <Card as="section" aria-label="The autoscaling thresholds and the queue">
          <h3 className="type-overline text-tone">Minutes of backlog, then clusters added</h3>
          <div className="mt-2">
            <AutoscaleTable loadMin={frame.loadMin} />
          </div>
          <div className="mt-3">
            <BurstChart result={run} now={min} minutes={BURST_MIN} />
          </div>
        </Card>
      }
    />
  );
}

export const step3: StepDef = {
  station: ST,
  zone: "Back room",
  script: {
    duration: BURST_END,
    speeds: [1, 2],
    beats: [
      { id: "burst", label: "Burst", at: BURST_AT * BURST_PACE },
      { id: "open", label: "Windows open", at: 9 * BURST_PACE },
      { id: "quiet", label: "Quiet time", at: 30 * BURST_PACE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["counter-window", "queue-lane", "photon-bot", "manager-bot"]), context: legendFromDictionary(["size-plate"]) },
  realNames: REAL_NAMES[3],
};
