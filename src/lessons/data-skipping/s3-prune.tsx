"use client";

import { usePassed } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { FILTERS } from "../tuning-shop";
import { FILTER_ORDER, FILTER_SHORT, fmtBytes, plural, runFilter, TABLES, type FilterId } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { FramePlates, labelPlate, ST, useRestart, Wall } from "./wall";

/* Step 3 · Mechanism — filters meet stats: pick a filter; files whose ranges cannot match grey out before any is read. */

const T = { filter: 1400, end: 2800 } as const;

function useRun() {
  const filter = useSkipping((s) => s.filter);
  const done = usePassed([T.filter]) > 0;
  const run = runFilter("date", filter);
  return { filter, done, run, kept: done ? run.keptIds : null };
}

function Scene() {
  const { done, run, kept } = useRun();
  const all = run.filesRead === run.filesTotal;
  const read = run.kept[0].id;
  const skipped = run.skipped[0]?.id;
  return (
    <>
      <World>
        <Wall files={TABLES.date} kept={kept} focus={done ? read : null} />
      </World>
      <FramePlates
        items={
          done
            ? [
                labelPlate("read", read, all ? ["EVERY RANGE", "FITS: ALL READ"] : ["RANGE FITS", "FILE IS READ"], all ? ["every range fits", "none pruned"] : ["range fits", "file scanned"], "var(--info-fill)"),
                ...(skipped === undefined ? [] : [labelPlate("skip", skipped, ["OUT OF RANGE", "NOT OPENED"], ["range misses", "file pruned"])]),
              ]
            : []
        }
      />
    </>
  );
}

function Overlays() {
  const { filter, run, done } = useRun();
  const set = useSkipping((s) => s.set);
  const restart = useRestart();
  const schedule = useSchedule();
  const pick = (f: FilterId) => restart(() => set({ filter: f }));
  const showMe = () => FILTER_ORDER.forEach((f, k) => schedule(() => pick(f), 200 + k * 3600));
  return (
    <>
      <MiniOverlay label="Files read" value={done ? `${run.filesRead} of ${run.filesTotal}` : "—"} />
      <ControlsOverlay>
        <ControlSegmented<FilterId> label="Filter" value={filter} onChange={pick} options={FILTER_ORDER.map((f) => ({ value: f, label: FILTER_SHORT[f] }))} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { filter, run, done } = useRun();
  const facts: Fact[] = [
    { id: "filter", label: "Filter", value: FILTERS[filter].sql.replace("WHERE ", ""), sub: "the predicate" },
    { id: "read", label: "Files read", value: done ? run.filesRead : "—", unit: done ? plural(run.filesRead, "file") : undefined, sub: `of ${run.filesTotal}`, better: "lower" },
    { id: "pruned", label: "Files pruned", value: done ? run.filesTotal - run.filesRead : "—", sub: "never opened" },
    { id: "bytes", label: "Size of files read", value: done ? fmtBytes(run.bytesRead) : "—", sub: `of ${fmtBytes(run.bytesTotal)} (illustrative)` },
  ];
  const l = PANELS[3].log;
  const log = useTimedLog("s3", [
    { at: 1, line: l[0] },
    { at: 700, line: l[1] },
    { at: T.filter, line: run.filesRead === run.filesTotal ? "▲ Every label fits: no file can be pruned" : l[2] },
    { at: T.filter + 600, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "File wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "filter", label: "Filter arrives", at: 0 },
      { id: "prune", label: "Files pruned", at: T.filter },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[3],
};
