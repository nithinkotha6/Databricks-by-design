"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { cn } from "@/lib/cn";
import { World } from "@/sim/Stage";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { bayOf, inspectOf, meterAt, STATIONS } from "../dispatch-tower";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { rcaProgress } from "../repair-bay";
import { BILLING_SQL, CLUSTER_ID, CLUSTER_NAME, DOC_SHAPE, fixedAtEntry, IDLE_DBU_PER_HOUR, USAGE_DAYS, USAGE_HOURS } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { UsageCard } from "./parts";
import { useIncident, type AutoTerm } from "./store";

/* Step 9 · Inspect: system.billing.usage (documented shape, placeholder values). The idle all-purpose cluster of the Dispatch Tower kit bills every hour with no job id; stop it and require auto-termination. */

const ST = inspectOf(STATIONS.bayAll);
const T = { end: 2200 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const BAY = bayOf(2);
const [MC, MR] = meterAt(2);
const AUTO_OPTIONS = [
  { value: "off" as const, label: "Off" },
  { value: "on" as const, label: "On" },
];

const TH = "bg-surface-sunk px-2 py-1 text-left font-semibold whitespace-nowrap text-text-secondary";

function fixesFor(stopped: boolean, auto: AutoTerm) {
  return stopped && auto === "on" ? [...fixedAtEntry(9), "stop-cluster" as const] : fixedAtEntry(9);
}

function Usage() {
  const row = useIncident((s) => s.usageRow);
  const set = useIncident((s) => s.set);
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">
        <span className="font-mono text-text-primary">system.billing.usage</span> · {DOC_SHAPE}. Cluster <span className="font-mono">{CLUSTER_ID}</span> ({CLUSTER_NAME}), SKU PREMIUM_ALL_PURPOSE_COMPUTE, <span className="font-mono">job_id</span> NULL.
      </p>
      <pre className="overflow-auto rounded-2 border border-border-subtle bg-surface-sunk p-2 type-mono-xs text-text-primary">{BILLING_SQL.join("\n")}</pre>
      <table className="w-full border-collapse type-mono-xs" aria-label="DBU a day of the all-purpose cluster">
        <thead>
          <tr>
            {["usage_date", "billing_origin_product", "usage_quantity", "usage_unit", "what happened"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {USAGE_DAYS.map((d) => (
            <tr key={d.date} tabIndex={0} aria-selected={row === d.date} onClick={() => set({ usageRow: row === d.date ? null : d.date })} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && set({ usageRow: row === d.date ? null : d.date })} className={cn("cursor-pointer border-t border-border-subtle text-text-primary hover:bg-surface-hover", row === d.date && "bg-surface-hover ring-2 ring-focus-ring ring-inset")}>
              <td className="px-2 py-1">{d.date}</td>
              <td className="px-2 py-1">ALL_PURPOSE</td>
              <td className={cn("px-2 py-1", d.dbu > 60 && "font-semibold text-warning-text")}>{d.dbu}</td>
              <td className="px-2 py-1">DBU</td>
              <td className="px-2 py-1">{d.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Hourly() {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-body-s text-text-secondary">The same cluster by hour (usage_start_time): a flat {IDLE_DBU_PER_HOUR} DBU every hour, through the night, with no job id. {DOC_SHAPE}.</p>
      <table className="w-full border-collapse type-mono-xs" aria-label="Hourly usage of the all-purpose cluster">
        <thead>
          <tr>
            {["usage_start_time", "usage_quantity", "job_id"].map((h) => (
              <th key={h} className={TH}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {USAGE_HOURS.map((h) => (
            <tr key={h.start} className="border-t border-border-subtle text-text-primary">
              <td className="px-2 py-1">{h.start}</td>
              <td className="px-2 py-1">{h.dbu}</td>
              <td className="px-2 py-1 text-text-secondary">NULL</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Scene() {
  const stopped = useIncident((s) => s.stopped);
  const row = useIncident((s) => s.usageRow);
  const items: PlateItem[] = stopped
    ? [{ id: "bay", at: [(BAY.c0 + BAY.c1) / 2, (BAY.r0 + BAY.r1) / 2, 0.4], dx: -60, dy: -70, ring: "var(--success-text)", factory: ["CLUSTER TERMINATED", "THE METER IS AT ZERO"], technical: ["cluster state: TERMINATED", "0.0 DBU/h"] }]
    : [
        { id: "bay", at: [(BAY.c0 + BAY.c1) / 2, (BAY.r0 + BAY.r1) / 2, 0.4], dx: -60, dy: -70, ring: "var(--warning-text)", factory: ["CREW STANDING IDLE", "NOBODY IS USING IT"], technical: [`${CLUSTER_NAME}: running, no job id`, "all-purpose compute"] },
        { id: "meter", at: [MC, MR, 0.8], dx: 20, dy: -50, ring: "var(--warning-text)", factory: ["STILL BILLED EVERY HOUR"], technical: [`${IDLE_DBU_PER_HOUR} DBU/h (illustrative)`] },
      ];
  return (
    <>
      <World>
        <UsageCard c={BAY.c0 + 6} r={BAY.r0 - 0.4} lit={row} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { stopped, autoTerm } = useIncident((s) => s);
  const set = useIncident((s) => s.set);
  const update = (nextStopped: boolean, nextAuto: AutoTerm) => set({ stopped: nextStopped, autoTerm: nextAuto, fixed: fixesFor(nextStopped, nextAuto) });
  const showMe = () => {
    open();
    set({ stopped: false, autoTerm: "off", fixed: fixedAtEntry(9), usageRow: "2026-12-05" });
    schedule(() => update(true, "off"), 1800);
    schedule(() => update(true, "on"), 3200);
  };
  return (
    <>
      <MiniOverlay label="Meter" value={stopped ? "0.0 DBU/h" : `${IDLE_DBU_PER_HOUR} DBU/h`} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open system.billing.usage</ControlButton>
        <ControlButton onClick={() => update(true, autoTerm)} disabled={stopped}>
          Stop the cluster
        </ControlButton>
        <ControlSegmented<AutoTerm> label="Auto-terminate" value={autoTerm} onChange={(v) => update(stopped, v)} options={AUTO_OPTIONS} />
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer
        title="SYSTEM.BILLING.USAGE"
        tabs={[
          { id: "daily", label: "By day", content: <Usage /> },
          { id: "hourly", label: "By hour", content: <Hourly /> },
        ]}
      />
    </>
  );
}

function Panel() {
  const stopped = useIncident((s) => s.stopped);
  const autoTerm = useIncident((s) => s.autoTerm);
  const fixed = useIncident((s) => s.fixed);
  const filled = Object.values(rcaProgress(fixed)).filter((v) => v === "filled").length;
  const done = stopped && autoTerm === "on";
  const facts: Fact[] = [
    { id: "idle", label: "Cluster", value: stopped ? "Terminated" : "Running idle", sub: `${CLUSTER_NAME}, no job id`, live: !stopped },
    { id: "meter", label: "Meter", value: stopped ? "0.0 DBU/h" : `${IDLE_DBU_PER_HOUR} DBU/h`, sub: "illustrative", better: "lower" },
    { id: "auto", label: "Auto-termination", value: autoTerm === "on" ? "Required" : "Not set", sub: done ? "set by a cluster policy" : "so it cannot happen again" },
    { id: "rca", label: "RCA fields filled", value: `${filled} of 4`, sub: "prevent fills in with this step" },
  ];
  const log = useTimedLog("s9", [
    { at: 1, line: "● The meter reads high and nothing is running" },
    { at: 2, line: "▲ One all-purpose cluster bills every hour with no job id" },
    { at: 3, line: stopped ? "✓ The cluster is terminated: the meter is at zero" : "● Stop it" },
    { at: 4, line: autoTerm === "on" ? "✓ Auto-termination is required from now on" : "● Require auto-termination" },
  ]);
  return <MigPanel specs={PANELS} n={9} facts={facts} log={log} action={<InspectCard label="Open system.billing.usage" onOpen={open} />} />;
}

export const step9: StepDef = {
  station: ST,
  zone: "Billing",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "meter", label: "The meter", at: 0 },
      { id: "inspect", label: "Inspect", at: 1200 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["power-meter", "cluster-hall", "records-board"]), context: [] },
  realNames: REAL_NAMES[9],
};
