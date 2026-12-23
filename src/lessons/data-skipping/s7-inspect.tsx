"use client";

import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { Screen } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { SCREEN_F, STATIONS, frameAt, inspectOf } from "../tuning-shop";
import { fmtBytes, fmtCount, REAL, realCase, type RealFilter, type RealLayout } from "./data";
import { skippingTabs } from "./drawer";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { FramePlates } from "./wall";

/* Step 7 · Inspect — the REAL scan numbers (captured, open-source Delta Lake) on the control screen and in the drawer; the Databricks query-profile shape is in the third tab. */

const ST7 = inspectOf(STATIONS.screen);
const T = { end: 2200, inspect: 1000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const CARD_W = 320;
const SHORT: Record<RealFilter, string> = { day: "order_date, 1 day", week: "order_date, 7 days", ts: "order_ts, 1 day" };

function useCase() {
  const layout = useSkipping((s) => s.realLayout);
  const filter = useSkipping((s) => s.realFilter);
  const tsStats = useSkipping((s) => s.tsStats);
  return { layout, filter, tsStats, c: realCase(layout, filter, tsStats) };
}

function ScanCard({ rows, footer }: { rows: Array<{ label: string; value: string; tone?: "danger" | "good" }>; footer: string }) {
  return (
    <div className="h-full overflow-hidden rounded-3 border border-[var(--mat-machine-edge)] bg-[#F9F5ED] text-[#1B3139] shadow-e2 dark:bg-[#E9E1D1]">
      <p className="bg-[var(--mat-machine-top)] px-3 py-1.5 type-mono-xs font-semibold">Scan · captured, not live</p>
      <dl className="flex flex-col gap-0.5 px-3 py-2 type-mono-xs">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3">
            <dt>{r.label}</dt>
            <dd className="font-semibold" style={r.tone ? { color: r.tone === "danger" ? "var(--danger-fill)" : "var(--success-fill)" } : undefined}>
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="px-3 pb-2 type-mono-xs opacity-75">{footer}</p>
    </div>
  );
}

function Scene() {
  const { filter, c } = useCase();
  const all = c.q.filesRead === c.q.totalFiles;
  const rows = [
    { label: "Table", value: c.table === "clustered + stats column" ? "clustered, order_ts indexed" : c.table },
    { label: "Filter", value: SHORT[filter] },
    { label: "Files read", value: `${c.q.filesRead} of ${c.q.totalFiles}`, tone: all ? ("danger" as const) : ("good" as const) },
    { label: "Files skipped", value: fmtCount(c.skipped) },
    { label: "Size of files read", value: fmtBytes(c.q.scan.filesSize ?? 0) },
    { label: "Rows out of the scan", value: fmtCount(c.q.scan.numOutputRows ?? 0) },
  ];
  const [sx, sy] = frameAt(ST7, (SCREEN_F.c0 + SCREEN_F.c1) / 2, SCREEN_F.r1, SCREEN_F.h);
  const card: [number, number, number, number] = [sx - 40 - CARD_W / 2, sy + 22, sx - 40 + CARD_W / 2, sy + 22 + 168];
  return (
    <>
      <FramePlates
        items={[
          { id: "card", side: "left", y: sy + 22 + 40, to: [card[0], sy + 22 + 40], edgeX: card[0], factory: ["REAL SCAN", "NUMBERS"], technical: ["scan node", "numFiles, filesSize"], ring: all ? "var(--danger-fill)" : "var(--success-text)" },
        ]}
      />
      <Screen>
        <Callout rect={card}>
          <ScanCard rows={rows} footer={`Delta Lake ${REAL.delta} · Spark ${REAL.spark} · a laptop`} />
        </Callout>
      </Screen>
    </>
  );
}

type SegLayout = RealLayout;
type SegStats = "off" | "on";

function Overlays() {
  const { layout, filter, tsStats, c } = useCase();
  const set = useSkipping((s) => s.set);
  const schedule = useSchedule();
  const showMe = () => {
    open();
    const seq: Array<[RealLayout, RealFilter, boolean]> = [
      ["clustered", "day", false],
      ["clustered", "week", false],
      ["random", "day", false],
      ["clustered", "ts", false],
      ["clustered", "ts", true],
    ];
    seq.forEach(([l, f, s], k) => schedule(() => set({ realLayout: l, realFilter: f, tsStats: s }), 400 + k * 1500));
  };
  return (
    <>
      <MiniOverlay label="Files read (captured)" value={`${c.q.filesRead} of ${c.q.totalFiles}`} />
      <ControlsOverlay>
        <ControlSegmented<SegLayout>
          label="Table layout"
          value={layout}
          onChange={(v) => set({ realLayout: v, tsStats: false })}
          options={[
            { value: "clustered", label: "Clustered" },
            { value: "random", label: "Random" },
          ]}
        />
        <ControlSegmented<RealFilter>
          label="Filter"
          value={filter}
          onChange={(v) => set({ realFilter: v, tsStats: v === "ts" ? tsStats : false })}
          options={[
            { value: "day", label: "One day" },
            { value: "week", label: "One week" },
            { value: "ts", label: "order_ts" },
          ]}
        />
        <ControlSegmented<SegStats>
          label="order_ts statistics"
          value={tsStats ? "on" : "off"}
          onChange={(v) => set(v === "on" ? { tsStats: true, realFilter: "ts", realLayout: "clustered" } : { tsStats: false })}
          options={[
            { value: "off", label: "Off" },
            { value: "on", label: "On" },
          ]}
        />
        <ControlButton onClick={open}>Open the numbers</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Scan numbers and statistics" tabs={skippingTabs()} />
    </>
  );
}

function Panel() {
  const { c } = useCase();
  const facts: Fact[] = [
    { id: "read", label: "Files read", value: `${c.q.filesRead} of ${c.q.totalFiles}`, sub: "captured: scan node numFiles", better: "lower" },
    { id: "skipped", label: "Files skipped", value: c.skipped, sub: "total minus read" },
    { id: "bytes", label: "Size of files read", value: fmtBytes(c.q.scan.filesSize ?? 0), sub: "captured: filesSize" },
    { id: "rows", label: "Rows out of the scan", value: fmtCount(c.q.scan.numOutputRows ?? 0), sub: `the answer has ${fmtCount(c.q.rows)}` },
  ];
  const l = PANELS[7].log;
  const log = useTimedLog("s7", [
    { at: 1, line: l[0] },
    { at: 500, line: l[1] },
    { at: 800, line: l[2] },
    { at: T.inspect, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the numbers" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST7,
  zone: "Control room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "scan", label: "A scan finished", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["control-screen"]), context: [] },
  realNames: REAL_NAMES[7],
};
