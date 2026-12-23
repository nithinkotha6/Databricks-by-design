"use client";

import { usePassed } from "@/sim/context";
import { World } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { PREDICT, PREDICT_FILE, TABLES } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { boardRect, FramePlates, labelEdge, labelPlate, ST, useRestart, Wall } from "./wall";

/* Step 1 · Setup — the fastest read is the one you skip: a filter runs and most files grey out before any is opened. */

const T = { filter: 1800, end: 3400 } as const;

function useRun() {
  const done = usePassed([T.filter]) > 0;
  return { done, kept: done ? PREDICT.keptIds : null };
}

function Scene() {
  const { done, kept } = useRun();
  const by0 = boardRect()[1];
  return (
    <>
      <World>
        <Wall files={TABLES.date} kept={kept} focus={done ? PREDICT_FILE.id : null} />
      </World>
      <FramePlates
        items={[
          { id: "label", side: "right", y: by0 + 22, to: labelEdge(9, "right"), factory: ["FILE LABEL", "SMALLEST → LARGEST"], technical: ["file statistics", "min → max per column"] },
          ...(done
            ? [
                labelPlate("skip", 40, ["SKIPPED", "NEVER OPENED"], ["pruned", "not opened"]),
                labelPlate("read", PREDICT_FILE.id, ["READ", "RANGE FITS"], ["scanned", "range fits"], "var(--info-fill)"),
              ]
            : []),
        ]}
      />
    </>
  );
}

function Overlays() {
  const { done } = useRun();
  const restart = useRestart();
  return (
    <>
      <MiniOverlay label="Files read" value={done ? `${PREDICT.filesRead} of ${PREDICT.filesTotal}` : "—"} />
      <ControlsOverlay>
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { done } = useRun();
  const facts: Fact[] = [
    { id: "filter", label: "Filter", value: "order_date = '2026-03-01'", sub: "one day of a year" },
    { id: "files", label: "Files in the table", value: PREDICT.filesTotal, unit: "files", sub: "illustrative" },
    { id: "read", label: "Files read", value: done ? PREDICT.filesRead : "—", sub: "opened by the scan", better: "lower" },
    { id: "skipped", label: "Files skipped", value: done ? PREDICT.filesTotal - PREDICT.filesRead : "—", sub: "never opened" },
  ];
  const l = PANELS[1].log;
  const log = useTimedLog("s1", [
    { at: 1, line: l[0] },
    { at: 900, line: l[1] },
    { at: T.filter, line: l[2] },
  ]);
  return <MigPanel specs={PANELS} n={1} facts={facts} log={log} />;
}

export const step1: StepDef = {
  station: ST,
  zone: "File wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "wall", label: "The wall", at: 0 },
      { id: "filter", label: "The filter runs", at: T.filter },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[1],
};
