"use client";

import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, inspectOf, QueueLane, ReportScreen } from "../service-counter";
import type { StepDef } from "../types";
import { columnsTab, pageTab, rowsOf, statementTab } from "./drawer";
import { fmtTime, queuePicture } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useStepCfg } from "./parts";
import { useBi } from "./store";
import { AT, BI_ST, SCREEN } from "./world";

/* Step 4 · Inspect — the query history of one page view in the Inspect drawer: the SHAPE of system.query.history (docs) with placeholder rows from the modelled meters. */

const ST = inspectOf(BI_ST);
const T = { inspect: 900, end: 2000 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);

function Scene() {
  const { cfg, res } = useStepCfg(4);
  const row = useBi((s) => s.row4);
  const r = row === null ? null : rowsOf(cfg)[row];
  const waiting = queuePicture(res, 60);
  const items: PlateItem[] = [
    { id: "screen", at: AT.screen, dx: 70, dy: 70, factory: ["ONE PAGE VIEW", "30 STATEMENTS IN THE HISTORY"], technical: ["30 rows in system.query.history", "client_application = Power BI"] },
    { id: "fact", at: AT.fact, dx: -10, dy: 70, ring: r ? "var(--focus-ring)" : undefined, factory: ["EVERY ROW READS THIS TABLE", "NO ROW FROM THE RESULT CACHE"], technical: ["read_bytes per row (placeholder)", "from_result_cache = false"] },
    ...(r
      ? [
          {
            id: "row",
            at: AT.queue,
            dx: 130,
            dy: 15,
            ring: "var(--focus-ring)",
            factory: [`ROW ${String((row ?? 0) + 1).padStart(2, "0")}: ${fmtTime(r.execution_duration_ms / 1000).toUpperCase()} TO RUN`, `${fmtTime(r.waiting_at_capacity_duration_ms / 1000).toUpperCase()} WAITING IN THE QUEUE`],
            technical: [`execution_duration_ms ${r.execution_duration_ms.toLocaleString("en-US")}`, `waiting_at_capacity_duration_ms ${r.waiting_at_capacity_duration_ms.toLocaleString("en-US")}`],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <ReportScreen c={SCREEN[0]} r={SCREEN[1]} state={res.verdict === "overloaded" ? "waiting" : "current"} docked={1} />
        <QueueLane count={waiting} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const { cfg } = useStepCfg(4);
  const row = useBi((s) => s.row4);
  const set = useBi((s) => s.set);
  const showMe = () => {
    open();
    [0, 9, 21].forEach((i, k) => schedule(() => useBi.getState().set({ row4: i }), 200 + k * 1800));
  };
  return (
    <>
      <MiniOverlay label="Statements per page view" value={String(rowsOf(cfg).length)} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the query history</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Query history · one page view" tabs={[pageTab(cfg, row, (i) => set({ row4: i })), statementTab(cfg, row), columnsTab()]} />
    </>
  );
}

function Panel() {
  const { cfg, res } = useStepCfg(4);
  const rows = rowsOf(cfg);
  const total = rows.reduce((a, r) => a + r.read_bytes, 0);
  const cached = rows.filter((r) => r.from_result_cache).length;
  const queued = rows.filter((r) => r.waiting_at_capacity_duration_ms > 0).length;
  const facts: Fact[] = [
    { id: "rows", label: "Rows per page view", value: rows.length, sub: "one SELECT per visual (placeholder rows)" },
    { id: "read", label: "Read by the page · modelled", value: fmtBytes(total), sub: "sum of read_bytes", better: "lower" },
    { id: "cache", label: "From the result cache", value: `${cached} of ${rows.length}`, sub: "from_result_cache" },
    { id: "wait", label: "Rows that queued · modelled", value: `${queued} of ${rows.length}`, sub: res.verdict === "overloaded" ? "waiting_at_capacity_duration_ms > 0" : "none had to wait", better: "lower" },
  ];
  const log = useTimedLog("s4", [
    { at: 1, line: PANELS[4].log[0] },
    { at: 500, line: PANELS[4].log[1] },
    { at: T.inspect, line: PANELS[4].log[2] },
  ]);
  return <MigPanel specs={PANELS} n={4} facts={facts} log={log} action={<InspectCard label="Open the query history" onOpen={open} />} />;
}

export const step4: StepDef = {
  station: ST,
  zone: "Query history",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "page", label: "One page view", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["report-screen", "query-token", "queue-lane", "table-bay"]), context: [] },
  realNames: REAL_NAMES[4],
};
