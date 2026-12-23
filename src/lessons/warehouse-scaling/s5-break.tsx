"use client";

import { Card } from "@/components/cards/Card";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import { Slider } from "@/components/ui/Slider";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { MAX_QUEUE, queueSlot, windowOf } from "../service-counter";
import { BurstWorld, scaleRows, useBurstFrames } from "./burst";
import { BURST_AT, BURST_END, BURST_MIN, BURST_PACE, FRONT_ST, burstRun, fmtInt } from "./model";
import { BurstChart, useRestart } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useScaling } from "./store";

/* Step 5 · Break it: the maximum is too low. The queue stays long and clients give up (a 10-minute client timeout, illustrative: the docs give no queue timeout); the queue holds at most 1,000 queries (documented). */

const ST = FRONT_ST;
const CLIENT_TIMEOUT_MIN = 10;

function useBreak() {
  const maxC = useScaling((s) => s.maxC5);
  const dashboards = useScaling((s) => s.dashboards5);
  const run = burstRun(dashboards, "classic", maxC);
  return { maxC, dashboards, run, ...useBurstFrames(run) };
}

function Scene() {
  const { maxC, frame, previous } = useBreak();
  const [qc, qr] = queueSlot(5);
  const top = windowOf(Math.max(0, maxC - 1));
  const atMax = frame.clusters >= maxC;
  const items: PlateItem[] = [
    {
      id: "queue",
      at: [qc, qr, 0.5],
      dx: 34,
      dy: 6,
      ring: frame.queued > 8 ? "var(--warning-text)" : undefined,
      factory: [`${fmtInt(frame.queued)} WAITING`, ...(frame.queued > 8 ? ["LONG QUEUE"] : [])],
      technical: [`${fmtInt(frame.queued)} queued (limit ${fmtInt(MAX_QUEUE)})`, `oldest waited ${frame.headWaitMin.toFixed(1)} min`],
    },
    ...(atMax && frame.queued > 0
      ? [{ id: "cap", at: [(top.c0 + top.c1) / 2, top.r0, 1.9] as const, dx: -40, dy: -42, ring: "var(--danger-text)", factory: ["AT THE MAXIMUM", "NO MORE WINDOWS CAN OPEN"], technical: [`max_num_clusters ${maxC} reached`, "queued queries wait for a free slot"] } satisfies PlateItem]
      : []),
    ...(frame.timedOut > 0
      ? [{ id: "gave", at: [qc, qr + 3, 0.5] as const, dx: 34, dy: 34, ring: "var(--danger-text)", factory: [`${fmtInt(frame.timedOut)} CLIENTS GAVE UP`, "10-MIN CLIENT TIMEOUT · ILLUSTRATIVE"], technical: [`${fmtInt(frame.timedOut)} queries abandoned by the client`, "client timeout 10 min (illustrative); statement_timeout counts from execution"] } satisfies PlateItem]
      : []),
  ];
  return (
    <>
      <BurstWorld frame={frame} previous={previous} type="classic" maxC={maxC} />
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { maxC, dashboards, frame } = useBreak();
  const set = useScaling((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ maxC5: 2, dashboards5: 60 });
    schedule(() => restart({ maxC5: 8, dashboards5: 60 }), 17000);
  };
  return (
    <>
      <MiniOverlay label="Gave up (illustrative)" value={`${fmtInt(frame.timedOut)} queries`} />
      <ControlsOverlay>
        <Slider label="Dashboards" value={dashboards} min={20} max={120} step={10} onChange={(v) => restart({ maxC5: maxC, dashboards5: v })} format={(v) => `${v} at once`} />
        <Slider label="Maximum clusters" value={maxC} min={1} max={8} step={1} onChange={(v) => restart({ maxC5: v, dashboards5: dashboards })} format={(v) => `${v}`} />
        <ControlButton onClick={() => restart({ maxC5: maxC, dashboards5: dashboards })}>Refresh the dashboards</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { maxC, dashboards, run, min, frame } = useBreak();
  const fixed = burstRun(dashboards, "classic", 8);
  const facts: Fact[] = [
    { id: "max", label: "Maximum clusters", value: maxC, sub: `at 8: ${fmtInt(fixed.timedOut)} give up, longest wait ${Math.round(fixed.maxWaitMin * 10) / 10} min (modelled)` },
    { id: "queued", label: "Queued now", value: fmtInt(frame.queued), sub: `peak ${fmtInt(run.peakQueued)} · documented limit ${fmtInt(MAX_QUEUE)}`, better: "lower" },
    { id: "gave", label: "Clients gave up", value: fmtInt(frame.timedOut), sub: `after ${CLIENT_TIMEOUT_MIN} min in line (illustrative client timeout)`, better: "lower" },
    { id: "rej", label: "Refused: queue full", value: fmtInt(frame.rejected), sub: `${fmtInt(dashboards * 10)} queries in the burst (illustrative)`, better: "lower" },
  ];
  const rows = scaleRows(run, `▲ ${dashboards} dashboards refresh: ${fmtInt(dashboards * 10)} queries (illustrative)`);
  const gaveUp = run.frames.find((f) => f.timedOut > 0);
  const full = run.frames.find((f) => f.rejected > 0);
  const log = useTimedLog("s5", [
    ...rows.slice(0, 2),
    { at: gaveUp ? Math.round(gaveUp.min * BURST_PACE) : undefined, line: `✕ Clients start to give up after ${CLIENT_TIMEOUT_MIN} min (illustrative)` },
    { at: full ? Math.round(full.min * BURST_PACE) : undefined, line: `✕ The queue is full: ${fmtInt(MAX_QUEUE)} queries is the limit` },
    ...rows.slice(2),
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={5}
      facts={facts}
      log={log}
      action={
        <Card as="section" aria-label="The queue with the maximum set too low">
          <h3 className="type-overline text-tone">Queue with a maximum of {maxC}</h3>
          <div className="mt-2">
            <BurstChart result={run} now={min} minutes={BURST_MIN} />
          </div>
        </Card>
      }
    />
  );
}

export const step5: StepDef = {
  station: ST,
  zone: "Too few",
  script: {
    duration: BURST_END,
    speeds: [1, 2],
    beats: [
      { id: "burst", label: "Burst", at: BURST_AT * BURST_PACE },
      { id: "long", label: "Long queue", at: 12 * BURST_PACE },
      { id: "gave", label: "Clients give up", at: 16 * BURST_PACE },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["queue-lane", "counter-window", "query-token", "shutter"]), context: legendFromDictionary(["service-counter"]) },
  realNames: REAL_NAMES[5],
};
