"use client";

import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { CLUSTER_QUERY_SLOTS, STATIONS, WarehouseBay, queueSlot, warehouseFrameAt, windowOf } from "../service-counter";
import { PANELS, REAL_NAMES } from "./panels";
import { crowdRun, fmtMin } from "./model";
import { useWa } from "./store";
import { Card, useBetween, useModelMin, useRestart } from "./stage";

/* Step 3 · Mechanism: cluster count = parallel counter windows. 40 queries arrive at once; each open window serves up to 10 at a time and the rest wait in line. */

const ST = STATIONS.front;
const QUERIES = 40;
const MINUTES = 6;
const PACE = 1400;
const START = 600;
const T = { end: START + MINUTES * PACE + 400 } as const;
const OPTIONS = [1, 2, 4, 8] as const;

function useRun() {
  const clusters = useWa((s) => s.clusters);
  const result = crowdRun(QUERIES, clusters, "Small", 0.5, MINUTES);
  const min = useModelMin(START, PACE);
  const frame = warehouseFrameAt(result, min);
  const previous = warehouseFrameAt(result, Math.max(0, min - 0.5));
  const all = result.frames.find((f) => f.finished >= QUERIES);
  return { clusters, result, min, frame, previous, allDoneMin: all ? all.min : undefined };
}

function Scene() {
  const { frame, previous } = useRun();
  const progress = useBetween(START, START + MINUTES * PACE);
  const win = windowOf(0);
  const [qc, qr] = queueSlot(7);
  const items: PlateItem[] = [
    { id: "windows", at: [(win.c0 + win.c1) / 2, win.r0 + 2.4, 2.2], dx: -30, dy: -78, factory: ["ALL WINDOWS ALIKE", "SAME SIZE EACH"], technical: ["Every cluster is the same size", "min/max clusters set the count"] },
    { id: "queue", at: [qc, qr, 0.6], dx: 40, dy: 10, factory: [`${QUERIES} QUESTIONS AT ONCE`, "MODELLED"], technical: [`${QUERIES} concurrent queries`, "modelled"] },
  ];
  return (
    <>
      <World>
        <WarehouseBay frame={frame} previous={previous} type="classic" size="Small" maxClusters={8} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Card
          x={50}
          y={640}
          w={330}
          title="40 QUERIES AT ONCE · MODELLED"
          rows={[
            ["Served", `${frame.finished} of ${QUERIES}`],
            ["Running / waiting", `${frame.running} / ${frame.queued}`],
          ]}
          progress={progress}
        />
      </Screen>
    </>
  );
}

function Overlays() {
  const { frame, clusters } = useRun();
  const set = useWa((s) => s.set);
  const restart = useRestart(set);
  const schedule = useSchedule();
  const showMe = () => {
    restart({ clusters: 1 });
    schedule(() => restart({ clusters: 4 }), 6000);
    schedule(() => restart({ clusters: 8 }), 11500);
  };
  return (
    <>
      <MiniOverlay label="Waiting in line" value={String(frame.queued)} />
      <ControlsOverlay>
        <ControlSegmented<string> label="Counter windows (clusters)" value={String(clusters)} onChange={(v) => restart({ clusters: Number(v) })} options={OPTIONS.map((n) => ({ value: String(n), label: String(n) }))} />
        <ControlButton onClick={() => restart({ clusters })}>Send {QUERIES} queries</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { clusters, frame, allDoneMin, result } = useRun();
  const facts: Fact[] = [
    { id: "open", label: "Windows open", value: clusters, sub: `${clusters * CLUSTER_QUERY_SLOTS} queries at a time (10 per cluster, the docs' recommendation)` },
    { id: "waiting", label: "Waiting now (modelled)", value: frame.queued, sub: `longest line: ${result.peakQueued}`, better: "lower" },
    { id: "last", label: "Last query served after (modelled)", value: allDoneMin === undefined ? "not yet" : fmtMin(allDoneMin), sub: "all 40 queries", better: "lower" },
    { id: "size", label: "Size of each window", value: "Small", sub: "4 workers, the same in every window" },
  ];
  const l = PANELS[3].log;
  const log = useTimedLog("s3", [
    { at: START, line: l[0] },
    { at: START + 400, line: l[1] },
    { at: START + 800, line: clusters >= 4 ? "● The line is short: most queries start at once" : l[2] },
    { at: allDoneMin === undefined ? undefined : START + Math.round(allDoneMin * PACE), line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Back room",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "arrive", label: "Queries arrive", at: START },
      { id: "serve", label: "Served", at: START + 2 * PACE },
      { id: "done", label: "Done", at: T.end - 100 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["counter-window", "queue-lane", "query-token", "size-plate", "power-meter"]), context: [] },
  realNames: REAL_NAMES[3],
};
