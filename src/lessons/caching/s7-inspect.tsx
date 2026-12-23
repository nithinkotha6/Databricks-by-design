"use client";

import { World } from "@/sim/Stage";
import { InspectCard } from "@/components/cards/ActionCards";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { AnswerRack, fmtBytes, Stockroom } from "../service-counter";
import type { StepDef } from "../types";
import { HISTORY_ROLES, historyTab, keyTab, LINE_OF, profileTab } from "./drawer";
import { diskRun, MS, TABLE_BYTES, V0, V1 } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { Cluster, Ledger } from "./parts";
import { useCaching } from "./store";
import { pageAt, RACK_F, STATIONS, STOCK_F, WINDOW_AT } from "./world";

/* Step 7 · Inspect — placeholder rows in the shape of system.query.history in the Inspect drawer; each line rings the cache it shows. The values are placeholders from the model. */

const ST = STATIONS.inspect;
const T = { inspect: 1000, end: 2400 } as const;
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const WARM = diskRun("warm", false);
const CHANGED = diskRun("warm", true);
const ring = "var(--focus-ring)";

function Scene() {
  const line = useCaching((s) => s.line);
  const role = line === null ? null : HISTORY_ROLES[line];
  const rack = role === "update" ? "invalidated" : "hit";
  const pct = role === "update" ? CHANGED.pct : WARM.pct;
  const [pc, pr] = pageAt(2);
  const items: PlateItem[] = [
    {
      id: "rack",
      at: [(RACK_F.c0 + RACK_F.c1) / 2, RACK_F.r0, RACK_F.h],
      dx: -20,
      dy: -40,
      ring: role === "result" || role === "update" ? ring : undefined,
      factory: role === "update" ? ["RACK MISSES", "from_result_cache FALSE"] : ["ANSWER RACK", "from_result_cache TRUE"],
      technical: role === "update" ? ["from_result_cache false", "table updated: invalidated"] : ["from_result_cache true", "cache_origin_statement_id"],
    },
    {
      id: "stock",
      at: [(STOCK_F.c0 + STOCK_F.c1) / 2, STOCK_F.r0, STOCK_F.h],
      dx: -10,
      dy: -46,
      ring: role === "disk" || role === "update" ? ring : undefined,
      factory: ["STOCKROOM", `read_io_cache_percent ${pct}`],
      technical: ["Disk cache", `read_io_cache_percent ${pct} (placeholder)`],
    },
    {
      id: "ledger",
      at: [pc + 0.3, pr, 0.6],
      dx: 24,
      dy: -56,
      ring: role === "update" ? ring : undefined,
      factory: [`LEDGER · v${V1}`, "AFTER THE UPDATE"],
      technical: [`table version ${V1}`, "after the UPDATE"],
    },
    {
      id: "window",
      at: [WINDOW_AT[0], 52.9, 2.2],
      dx: 20,
      dy: -50,
      ring: role === "cold" ? ring : undefined,
      factory: ["COUNTER WINDOW", "EVERY ROW IS ONE STATEMENT"],
      technical: ["SQL warehouse", "one statement_id per row"],
    },
  ];
  return (
    <>
      <World>
        <Ledger versions={[V0 - 1, V0, V1]} />
        <AnswerRack f={RACK_F} state={rack} />
        <Stockroom f={STOCK_F} state="hit" pct={pct} />
        <Cluster />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const schedule = useSchedule();
  const set = useCaching((s) => s.set);
  const line = useCaching((s) => s.line);
  const showMe = () => {
    open();
    set({ line: LINE_OF.cold });
    schedule(() => useCaching.getState().set({ line: LINE_OF.result }), 1800);
    schedule(() => useCaching.getState().set({ line: LINE_OF.disk }), 3600);
    schedule(() => useCaching.getState().set({ line: LINE_OF.update }), 5400);
  };
  const role = line === null ? null : HISTORY_ROLES[line];
  const value = role === "result" ? "result cache" : role === "update" ? `${CHANGED.pct}% disk cache` : role === "disk" ? `${WARM.pct}% disk cache` : role === "cold" ? "0% · storage" : "pick a line";
  return (
    <>
      <MiniOverlay label="Served from · placeholder" value={value} />
      <ControlsOverlay>
        <ControlButton onClick={open}>Open the history</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
      <InspectDrawer title="Query history · shape from the docs" tabs={[historyTab(line, (l) => set({ line: l })), profileTab(), keyTab()]} />
    </>
  );
}

function Panel() {
  const facts: Fact[] = [
    { id: "result", label: "from_result_cache", value: "true", sub: "row 2: the rack answered (placeholder)" },
    { id: "disk", label: "read_io_cache_percent", value: WARM.pct, sub: `row 3: the stockroom served ${fmtBytes(WARM.bytesFromCache)} of ${fmtBytes(TABLE_BYTES)} (modelled)` },
    { id: "after", label: "After an update", value: `${CHANGED.pct}%`, sub: `row 4: ${CHANGED.cachedAtStart} of 11 files still cached (modelled)` },
    { id: "time", label: "total_duration_ms", value: `${MS.storage} → ${MS.result}`, sub: "cold query, then the result cache (modelled)", better: "lower" },
  ];
  const log = useTimedLog("s7", [
    { at: 1, line: PANELS[7].log[0] },
    { at: 500, line: PANELS[7].log[1] },
    { at: T.inspect, line: PANELS[7].log[2] },
    { at: T.inspect + 600, line: PANELS[7].log[3] },
  ]);
  return <MigPanel specs={PANELS} n={7} facts={facts} log={log} action={<InspectCard label="Open the history" onOpen={open} />} />;
}

export const step7: StepDef = {
  station: ST,
  zone: "Receipt",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "rows", label: "The rows", at: 0 },
      { id: "inspect", label: "Inspect", at: T.inspect },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["answer-rack", "stockroom", "ledger-page", "counter-window"]), context: [] },
  realNames: REAL_NAMES[7],
};
