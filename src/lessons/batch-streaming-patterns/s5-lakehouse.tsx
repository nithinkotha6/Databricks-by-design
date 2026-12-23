"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { LAKEHOUSE_CODE, TRIGGERS, bayAt, type TriggerId } from "../campus-blueprint";
import { CodeCard } from "./cards";
import { Flow, evenRuns, type Run } from "./flow";
import { TRIGGER_NAME, TRIGGER_SHORT } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useBsp, type Reader } from "./store";
import { ST_BAY } from "./world";

/* Step 5 · Mechanism: the lakehouse. The tables are Delta tables, so the same table is a batch table, a stream source and a stream sink; the code is one codebase and only the trigger line changes. */

const ST = ST_BAY.lakehouse;
const T = { end: 9000 } as const;

function useLake() {
  const reader = useBsp((s) => s.reader);
  const trig = useBsp((s) => s.trig5);
  return { reader, trig };
}

const runsOf = (reader: Reader, trig: TriggerId): Run[] =>
  reader === "batch" ? [{ n: 1, t0: 700, t1: 7600, rows: 6, scale: 1.1 }] : trig === "continuous" ? evenRuns(4, 700, 1900, 3800) : trig === "hourly" ? evenRuns(2, 800, 3600, 3800, 1, 4, 0.9) : [{ n: 1, t0: 900, t1: 7600, rows: 6, scale: 1.1 }];

const WRITE = LAKEHOUSE_CODE.write.replace(".toTable", "\n.toTable");

function codeLines(reader: Reader, trig: TriggerId): { tech: string[]; factory: string[]; hot: number } {
  if (reader === "batch") {
    return {
      tech: [LAKEHOUSE_CODE.read.replace("readStream", "read"), LAKEHOUSE_CODE.transform, 'revenue.write.mode("overwrite").saveAsTable("contoso.gold.revenue")', "# a batch query reads the table once and stops"],
      factory: ["Read the bronze table once", "Add up revenue by day and region", "Write the gold table", "A batch run reads once and stops"],
      hot: 0,
    };
  }
  const [w1, w2] = WRITE.split("\n");
  return {
    tech: [LAKEHOUSE_CODE.read, LAKEHOUSE_CODE.transform, w1, `  ${TRIGGERS[trig].line}`, `  ${w2}`, `# ${TRIGGERS[trig].started}`],
    factory: ["Read the bronze table as a stream: only new rows", "Add up revenue by day and region: the same step", "Write the gold table and keep a checkpoint", trig === "continuous" ? "Trigger: keep running, batch after batch" : "Trigger: take what is new, then stop", "Into the gold table", TRIGGERS[trig].started],
    hot: 3,
  };
}

function Scene() {
  const { reader, trig } = useLake();
  const c = codeLines(reader, trig);
  const items: PlateItem[] = [
    { id: "bronze", at: bayAt("lakehouse", 4.6, 3.4, 0.7), dx: -118, dy: -24, factory: ["BRONZE TABLE", reader === "batch" ? "READ AS A BATCH" : "READ AS A STREAM"], technical: ["contoso.bronze.orders", reader === "batch" ? "spark.read.table" : "readStream.table"] },
    { id: "silver", at: bayAt("lakehouse", 8, 3.4, 0.7), dx: -50, dy: -58, factory: ["SILVER TABLE", "SINK OF ONE LINE, SOURCE OF THE NEXT"], technical: ["contoso.silver.orders", "a Delta table is both"] },
    { id: "gold", at: bayAt("lakehouse", 11.4, 3.4, 0.7), dx: 16, dy: -24, factory: ["GOLD TABLE", "WRITTEN BY THE STREAM"], technical: ["contoso.gold.revenue", "toTable(...), also read by batch"] },
  ];
  return (
    <>
      <World>
        <Flow key={`${reader}-${trig}`} pattern="lakehouse" lane="line" runs={runsOf(reader, trig)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <CodeCard lines={c.tech} factory={c.factory} hot={c.hot} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { reader, trig } = useLake();
  const set = useBsp((s) => s.set);
  const apply = (patch: { reader?: Reader; trig5?: TriggerId }) => {
    const cur = useBsp.getState();
    player.reset();
    set({ reader: cur.reader, trig5: cur.trig5, ...patch });
    player.play();
  };
  const showMe = () => {
    const seq: Array<{ reader: Reader; trig5: TriggerId }> = [
      { reader: "batch", trig5: "continuous" },
      { reader: "stream", trig5: "continuous" },
      { reader: "stream", trig5: "hourly" },
      { reader: "stream", trig5: "daily" },
    ];
    seq.forEach((p, i) => schedule(() => apply(p), i * 5200));
  };
  return (
    <>
      <MiniOverlay label="Same table, read as" value={reader === "batch" ? "a batch" : `a stream · ${TRIGGER_SHORT[trig].toLowerCase()}`} />
      <ControlsOverlay>
        <ControlSegmented<Reader>
          label="Read bronze as"
          value={reader}
          onChange={(v) => apply({ reader: v })}
          options={[
            { value: "batch", label: "Batch" },
            { value: "stream", label: "Stream" },
          ]}
        />
        {reader === "stream" && (
          <ControlSegmented<TriggerId>
            label="Trigger"
            value={trig}
            onChange={(v) => apply({ trig5: v })}
            options={[
              { value: "continuous", label: TRIGGER_SHORT.continuous },
              { value: "hourly", label: TRIGGER_SHORT.hourly },
              { value: "daily", label: TRIGGER_SHORT.daily },
            ]}
          />
        )}
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { reader, trig } = useLake();
  const facts: Fact[] = [
    { id: "src", label: "Source", value: "Delta table", sub: "contoso.bronze.orders" },
    { id: "sink", label: "Sink", value: "Delta table", sub: "contoso.gold.revenue" },
    { id: "read", label: "Read as", value: reader === "batch" ? "A batch" : "A stream", sub: reader === "batch" ? "the whole table, once" : "only the new commits" },
    { id: "trig", label: "Trigger", value: reader === "batch" ? "None" : TRIGGER_NAME[trig], sub: reader === "batch" ? "a batch query runs once" : TRIGGERS[trig].started },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: "● Bronze, silver and gold are Delta tables" },
    { at: 2500, line: reader === "batch" ? "● A batch query reads the table once" : "● A stream reads the table's new commits as a source" },
    { at: 6500, line: reader === "batch" ? "✓ The same table can be read either way" : "✓ The result lands in a Delta table: the sink" },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Lakehouse",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "tables", label: "Delta tables", at: 0 },
      { id: "line", label: "One line", at: 700 },
      { id: "sink", label: "Sink", at: 6500 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["table-bay", "trigger-gate", "conveyor-belt", "batch-tray"]), context: [] },
  realNames: REAL_NAMES[5],
};
