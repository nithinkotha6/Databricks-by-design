"use client";

import { usePassed } from "@/sim/context";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtBytes, plural, PREDICT_FILE, runFilter, TABLES, type WallLayout } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { FramePlates, labelPlate, ST, useRestart, Wall } from "./wall";

/* Step 4 · Predict — how many files does order_date = '2026-03-01' read? Answered from the layout; after the answer the filter runs, and a what-if shuffles the files. */

/** The story starts after the Predict gate, so the learner answers before anything moves. */
const P = 900;
const T = { filter: P + 1100, end: P + 3200 } as const;
const CORRECT = "2";
const AFTER = "The labels are ranges and the files are in date order. That is all a skip needs.";

function useRun() {
  const layout = useSkipping((s) => s.layout);
  const done = usePassed([T.filter]) > 0;
  const run = runFilter(layout, "dateEq");
  return { layout, done, run, kept: done ? run.keptIds : null };
}

function Scene() {
  const { layout, done, run, kept } = useRun();
  const read = run.kept[0].id;
  return (
    <>
      <World>
        <Wall files={TABLES[layout]} kept={kept} focus={done ? read : null} />
      </World>
      <FramePlates
        items={done ? [labelPlate("read", read, run.filesRead === run.filesTotal ? ["EVERY RANGE", "FITS: ALL READ"] : ["RANGE FITS", "FILE IS READ"], run.filesRead === run.filesTotal ? ["every range fits", "none pruned"] : ["range fits", "file scanned"], "var(--info-fill)")] : []}
      />
    </>
  );
}

function Overlays() {
  const { predictLocked } = useLessonRuntime();
  const { layout, done, run } = useRun();
  const set = useSkipping((s) => s.set);
  const restart = useRestart();
  const pick = (l: WallLayout) => restart(() => set({ layout: l }));
  return (
    <>
      <MiniOverlay label="Files read" value={done ? `${run.filesRead} of ${run.filesTotal}` : "?"} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<WallLayout>
            label="What-if · Layout"
            value={layout}
            onChange={pick}
            options={[
              { value: "date", label: "In date order" },
              { value: "random", label: "Shuffled" },
            ]}
          />
        )}
        <ControlButton onClick={() => restart()} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { layout, done, run } = useRun();
  const p = predictOf(PANELS[4]);
  const reveal = PANELS[4].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const facts: Fact[] = [
    { id: "filter", label: "Filter", value: "order_date = '2026-03-01'", sub: "one day" },
    { id: "read", label: "Files read", value: done ? run.filesRead : "?", unit: done ? plural(run.filesRead, "file") : undefined, sub: `of ${run.filesTotal}`, better: "lower" },
    { id: "range", label: "Range that holds it", value: layout === "date" ? `${PREDICT_FILE.order_date.min.slice(5)} → ${PREDICT_FILE.order_date.max.slice(5)}` : "every file", sub: layout === "date" ? PREDICT_FILE.name : "shuffled layout" },
    { id: "bytes", label: "Size of files read", value: done ? fmtBytes(run.bytesRead) : "?", sub: "illustrative" },
  ];
  const l = PANELS[4].log;
  const log = useTimedLog("s4", [
    { at: P + 1, line: l[0] },
    { at: P + 500, line: l[1] },
    { at: T.filter, line: layout === "date" ? l[2] : "▲ Every label fits: no file pruned" },
    { at: T.filter + 400, line: layout === "date" ? l[3] : `✓ ${run.filesRead} files read` },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={4}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{AFTER}</p>}
        </div>
      }
    />
  );
}

export const step4: StepDef = {
  station: ST,
  zone: "File wall",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "ask", label: "Filter arrives", at: P + 1 },
      { id: "prune", label: "Files pruned", at: T.filter },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[4],
};
