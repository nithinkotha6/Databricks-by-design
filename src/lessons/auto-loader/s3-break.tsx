"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { useSchedule } from "../ledger-room/hooks";
import { FileEnvelope, LANE_R, STATIONS, at, slotAt, usePassedEach } from "../receiving-docks";
import { BATCHES_PER_DAY, callsAfter, discovery, filesOf, fmtN, lanesFor, NEW_DROPS, SIZES, walkOf, type SizeId } from "./model";
import { Clerk } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl } from "./store";

/* Step 3 · Break it — the same walk over a bigger folder: the cost follows the directory, not the new files. */

const ST = STATIONS.yard;
const FROM = 800;
const walkTo = (lanes: number) => FROM + 1800 * lanes + 400;
const runLength = (size: SizeId) => walkTo(lanesFor(filesOf(size))) + 1600;
const END = runLength("10m");

function useRun() {
  const size = useAl((s) => s.size);
  const files = filesOf(size);
  const lanes = lanesFor(files);
  const walk = walkOf(lanes, FROM, walkTo(lanes));
  const d = discovery("listing", files);
  const done = usePassedEach(walk.ends).filter(Boolean).length;
  return { size, files, lanes, walk, perBatch: d.perBatch, perDay: d.perDay, done, calls: callsAfter(d.perBatch, lanes, done) };
}

function Scene() {
  const { files, lanes, walk, perBatch, perDay, done } = useRun();
  const [c, r] = slotAt(NEW_DROPS[2].lane, NEW_DROPS[2].slot);
  const items: PlateItem[] = [
    { id: "clerk", at: at("yard", 0.6, LANE_R[0] + 1.05, 0), dx: 6, dy: 28, factory: ["LISTING CLERK"], technical: ["directory listing mode"] },
    { id: "files", at: [c, r, 0.9], dx: 20, dy: -40, ring: "var(--info-text)", factory: ["3 NEW FILES", "THE REST: LISTED AGAIN"], technical: ["every batch re-lists", `${fmtN(files)} files (illustrative)`] },
    ...(perBatch > lanes ? [{ id: "small", at: at("yard", 19.5, LANE_R[3] + 0.6, 0), dx: -270, dy: 34, ring: "var(--warning-text)", factory: [`DRAWN SMALL: ${lanes} LANES = ${lanes} OF ${fmtN(perBatch)} PAGES`], technical: [`${fmtN(perBatch)} list calls per batch`, "modelled"] } satisfies PlateItem] : []),
    ...(done === lanes ? [{ id: "day", at: at("yard", 8, 19.6, 0), dx: -40, dy: 40, ring: perDay > 100_000 ? "var(--warning-text)" : "var(--info-text)", factory: [`${fmtN(BATCHES_PER_DAY)} BATCHES A DAY`, `${fmtN(perDay)} LIST CALLS A DAY`], technical: ["a micro-batch every minute (illustrative)", "modelled"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {NEW_DROPS.map((d) => {
          const [fc, fr] = slotAt(d.lane, d.slot);
          return <FileEnvelope key={d.file.id} c={fc} r={fr} name={d.file.name} bytes={d.file.bytes} />;
        })}
        <Clerk walk={walk} total={perBatch} t0={FROM} t1={walkTo(lanes)} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const size = useAl((s) => s.size);
  const set = useAl((s) => s.set);
  const { perDay } = useRun();
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: SizeId) => {
    player.reset();
    set({ size: choice });
    player.play();
  };
  const showMe = () => {
    restart("5k");
    schedule(() => restart("1m"), runLength("5k") + 300);
    schedule(() => restart("10m"), runLength("5k") + runLength("1m") + 600);
  };
  return (
    <>
      <MiniOverlay label="List calls a day (modelled)" value={fmtN(perDay)} />
      <ControlsOverlay>
        <ControlSegmented<SizeId> label="Files in the folder" value={size} onChange={restart} options={SIZES.map((s) => ({ value: s.id, label: s.label }))} />
        <ControlButton onClick={() => restart(size)}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { files, lanes, walk, perBatch, perDay, done, calls } = useRun();
  const facts: Fact[] = [
    { id: "files", label: "Files in the folder", value: fmtN(files), unit: "files", sub: "illustrative · 3 are new" },
    { id: "calls", label: "List calls this batch", value: fmtN(calls), sub: `${fmtN(perBatch)} pages of 5,000 · modelled`, live: done < lanes, better: "lower" },
    { id: "day", label: "List calls a day", value: fmtN(perDay), sub: `a batch every minute · modelled`, better: "lower" },
    { id: "new", label: "New files found", value: 3, unit: "files", sub: "the cost is in the other " + fmtN(files - 3) },
  ];
  const log = useTimedLog("s3", [
    { at: FROM, line: `● Folder: ${fmtN(files)} files · ${fmtN(perBatch)} list ${perBatch === 1 ? "page" : "pages"}` },
    { at: walk.ends[lanes - 1], line: `▲ ${fmtN(perBatch)} list ${perBatch === 1 ? "call" : "calls"} in one batch` },
    { at: walk.ends[lanes - 1] + 200, line: `✕ ${fmtN(perDay)} list calls a day to find 3 files` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Yard",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Batch starts", at: 0 },
      { id: "walk", label: "The walk", at: FROM },
      { id: "cost", label: "The cost", at: walkTo(4) },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["listing-clerk", "landing-lot", "crate"]), context: [] },
  realNames: REAL_NAMES[3],
};
