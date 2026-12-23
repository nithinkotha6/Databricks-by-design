"use client";

import { usePassed } from "@/sim/context";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog } from "../kit";
import { MigPanel } from "../migration/panel";
import { fmtBytes, realRead, runFilter, TABLES, type WallLayout } from "./data";
import { PANELS, REAL_NAMES } from "./panels";
import { useSkipping } from "./store";
import { boardRect, FramePlates, labelPlate, ST, useRestart, Wall } from "./wall";

/* Step 5 · Break it — the same orders written in random order: every label spans the year, so every file overlaps the filter. */

const T = { shuffle: 1800, end: 3400 } as const;

function useRun() {
  const choice = useSkipping((s) => s.shuffled);
  const late = usePassed([T.shuffle]) > 0;
  const shuffled = choice === "random" && late;
  const layout: WallLayout = shuffled ? "random" : "date";
  const run = runFilter(layout, "dateEq");
  return { choice, shuffled, layout, run };
}

function Scene() {
  const { shuffled, layout, run } = useRun();
  const by0 = boardRect()[1];
  return (
    <>
      <World>
        <Wall files={TABLES[layout]} kept={run.keptIds} focus={run.kept[0].id} />
      </World>
      <FramePlates
        items={
          shuffled
            ? [
                { id: "shuffled", side: "right", y: by0 + 22, to: [boardRect()[2], by0 + 22], factory: ["SHUFFLED", "ROWS SPREAD AT RANDOM"], technical: ["random layout", "rows spread at random"] },
                labelPlate("span", 44, ["EVERY LABEL", "SPANS THE YEAR"], ["every range", "covers the year"], "var(--danger-fill)"),
              ]
            : [labelPlate("one", run.kept[0].id, ["ONE LABEL FITS", "DATE ORDER"], ["one range fits", "date order"], "var(--info-fill)")]
        }
      />
    </>
  );
}

function Overlays() {
  const { choice, run } = useRun();
  const set = useSkipping((s) => s.set);
  const restart = useRestart();
  const pick = (l: WallLayout) => restart(() => set({ shuffled: l }));
  return (
    <>
      <MiniOverlay label="Files read" value={`${run.filesRead} of ${run.filesTotal}`} />
      <ControlsOverlay>
        <ControlSegmented<WallLayout>
          label="Layout"
          value={choice}
          onChange={pick}
          options={[
            { value: "date", label: "In date order" },
            { value: "random", label: "Shuffled" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={() => pick("random")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { shuffled, run } = useRun();
  const facts: Fact[] = [
    { id: "read", label: "Files read", value: run.filesRead, unit: run.filesRead === 1 ? "file" : "files", sub: `of ${run.filesTotal}`, better: "lower" },
    { id: "size", label: "Size of files read", value: fmtBytes(run.bytesRead), sub: `of ${fmtBytes(run.bytesTotal)} (illustrative)` },
    { id: "real", label: "Real run: one day, by date", value: realRead("clustered", "day"), sub: "files read" },
    { id: "real2", label: "Real run: one day, random", value: realRead("random", "day"), sub: "files read" },
  ];
  const l = PANELS[5].log;
  const log = useTimedLog("s5", [
    { at: 1, line: "● Files in date order: the filter reads one file" },
    { at: shuffled ? T.shuffle : undefined, line: l[0] },
    { at: shuffled ? T.shuffle + 400 : undefined, line: l[1] },
    { at: shuffled ? T.shuffle + 800 : undefined, line: l[2] },
    { at: shuffled ? T.shuffle + 1200 : undefined, line: l[3] },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "File wall",
  script: {
    duration: T.end,
    speeds: [1, 2],
    beats: [
      { id: "ordered", label: "In date order", at: 0 },
      { id: "shuffle", label: "Shuffled", at: T.shuffle },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["packing-slip"]), context: [] },
  realNames: REAL_NAMES[5],
};
