"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { LANE_R, STATIONS, at, slotAt, usePassedEach } from "../receiving-docks";
import { callsAfter, fmtN, listCalls, NEW_DROPS, STEP2_FILES, walkOf } from "./model";
import { Clerk, FoundRing, Parcel } from "./parts";
import { PANELS, REAL_NAMES } from "./panels";
import { useAl, type Batch } from "./store";

/* Step 2 · Mechanism — directory listing: the clerk walks every lane in every micro-batch, even when nothing is new. */

const ST = STATIONS.yard;
const WALK_FROM = 900;
const WALK_TO = 7300;
const WALK = walkOf(4, WALK_FROM, WALK_TO);
const TOTAL = listCalls(STEP2_FILES);
const ROLL = 7900;
const END = 11800;
const rollAt = (i: number) => ROLL + i * 500;

function useWalked() {
  const done = usePassedEach(WALK.ends).filter(Boolean).length;
  return { done, calls: callsAfter(TOTAL, 4, done) };
}

function Scene() {
  const batch = useAl((s) => s.batch);
  const { done } = useWalked();
  const found = batch === "new" ? NEW_DROPS.filter((d) => done > d.lane) : [];
  const allDone = done === 4;
  const [rolled] = usePassedEach([rollAt(NEW_DROPS.length - 1)]);
  const [fc, fr] = slotAt(NEW_DROPS[1].lane, NEW_DROPS[1].slot);
  const items: PlateItem[] = [
    { id: "clerk", at: at("yard", 0.6, LANE_R[0] + 1.05, 0), dx: 6, dy: 28, factory: ["LISTING CLERK", "WALKS EVERY LANE"], technical: ["directory listing mode", "every micro-batch"] },
    { id: "page", at: at("yard", 19.5, LANE_R[3] + 0.6, 0), dx: -250, dy: 34, factory: ["ONE LANE = ONE LIST PAGE", "20,000 FILES · MODELLED"], technical: ["ADLS: up to 5,000 paths per call", "4 pages = 4 LIST calls"] },
    ...(allDone && !rolled ? [{ id: "found", at: [fc, fr, 0.9] as const, dx: 24, dy: -40, ring: "var(--info-text)", factory: batch === "new" ? ["FOUND 3 NEW"] : ["NOTHING NEW", "STILL 4 CALLS"], technical: batch === "new" ? ["names not on the roll yet"] : ["4 LIST calls anyway"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        {found.map((d) => {
          const [c, r] = slotAt(d.lane, d.slot);
          return !rolled ? <FoundRing key={d.file.id} c={c} r={r} /> : null;
        })}
        {batch === "new" && NEW_DROPS.map((d, i) => <Parcel key={d.file.id} file={d.file} lane={d.lane} slot={d.slot} t0={rollAt(i)} t1={rollAt(i) + 2600} />)}
        <Clerk walk={WALK} total={TOTAL} t0={WALK_FROM} t1={WALK_TO} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const batch = useAl((s) => s.batch);
  const set = useAl((s) => s.set);
  const { calls } = useWalked();
  // Reset wipes the step's slice, so set the choice after it.
  const restart = (choice: Batch) => {
    player.reset();
    set({ batch: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="List calls this batch" value={String(calls)} />
      <ControlsOverlay>
        <ControlSegmented<Batch> label="This batch" value={batch} onChange={restart} options={[{ value: "new", label: "3 new files" }, { value: "none", label: "Nothing new" }]} />
        <ControlButton onClick={() => restart(batch)}>Run another batch</ControlButton>
        <ShowMeLink onClick={() => restart("none")} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const batch = useAl((s) => s.batch);
  const { done, calls } = useWalked();
  const found = batch === "new" ? NEW_DROPS.filter((d) => done > d.lane).length : 0;
  const facts: Fact[] = [
    { id: "calls", label: "List calls this batch", value: calls, sub: "one per page of 5,000 · modelled", live: done < 4 },
    { id: "files", label: "Files in the folder", value: fmtN(STEP2_FILES), unit: "files", sub: "illustrative: 4 pages" },
    { id: "found", label: "New files found", value: found, unit: "files", sub: batch === "new" ? "names not recorded before" : "nothing new this batch" },
    { id: "lanes", label: "Lanes walked", value: `${done} of 4`, sub: "every lane, every batch" },
  ];
  const log = useTimedLog("s2", [
    { at: WALK_FROM, line: "● Micro-batch starts: the clerk lists the folder" },
    { at: WALK.ends[0], line: "● Lane 1 listed: 1 call" },
    { at: WALK.ends[3], line: `● Lane 4 listed: ${TOTAL} calls` },
    { at: batch === "new" ? ROLL : undefined, line: "✓ 3 new files found and sent to the dock" },
    { at: batch === "none" ? WALK.ends[3] + 300 : undefined, line: "● Nothing new: the walk was needed anyway" },
  ]);
  return <MigPanel specs={PANELS} n={2} facts={facts} log={log} />;
}

export const step2: StepDef = {
  station: ST,
  zone: "Yard",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "start", label: "Batch starts", at: 0 },
      { id: "walk", label: "The walk", at: WALK_FROM },
      { id: "found", label: "Found", at: WALK.ends[3] },
      { id: "check", label: "To the dock", at: ROLL },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["listing-clerk", "landing-lot", "crate", "receiving-dock"]), context: [] },
  realNames: REAL_NAMES[2],
};
