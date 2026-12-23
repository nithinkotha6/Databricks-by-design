"use client";

import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { fmtBytes, fmtCount, fmtMs } from "../repair-bay";
import { BranchTree } from "./branch";
import { PRESS_AT, SCAN_TL, ScanScene, SWARM_AT, WALL_PEDESTAL } from "./areas";
import { ProfileCard } from "./cards";
import { FILTER_SQL, scanProfile, scanView, SKIP_FILES, SMALL_SCAN } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { useTriage, type ScanCause } from "./store";
import { ST } from "./world";

/* Step 3 · Mechanism — Scan-bound: reading too much. Small files (the 11.01 heap and press, the profile is CAPTURED) or no skipping (the 11.02 file wall, an ILLUSTRATIVE 40-file table); latency MODELLED. */

const STATION = ST.scan;
const END = 5200;
const CAUSES = [
  { value: "small" as const, label: "Small files" },
  { value: "layout" as const, label: "No skipping" },
];
const FIX = [
  { value: "before" as const, label: "Before" },
  { value: "after" as const, label: "After" },
];
type FixChoice = "before" | "after";

function useCase() {
  const cause = useTriage((s) => s.cause);
  const fixed = useTriage((s) => s.fixed3);
  return { cause, fixed, p: scanProfile(cause, fixed), v: scanView(cause, fixed) };
}

function Scene() {
  const { cause, fixed, p } = useCase();
  const items: PlateItem[] = [];
  if (cause === "small") {
    items.push(
      fixed
        ? { id: "a", at: [SWARM_AT[0] + 3.5, PRESS_AT[1] + 2.4, 0.9], dx: 30, dy: -20, ring: "var(--success-text)", factory: [`${fmtCount(SMALL_SCAN.filesAfter)} FULL CRATES`, "ONE TRIP EACH"], technical: [`${fmtCount(SMALL_SCAN.filesAfter)} files after OPTIMIZE`, "target size 256 MB"] }
        : { id: "a", at: [SWARM_AT[0], SWARM_AT[1], 0.4], dx: 40, dy: -34, ring: "var(--warning-text)", factory: [`${fmtCount(SMALL_SCAN.files)} TINY ENVELOPES`, "ONE TRIP EACH (ILLUSTRATIVE)"], technical: [`read_files = ${fmtCount(SMALL_SCAN.files)}`, "about 400 KB each (illustrative)"] },
    );
  } else {
    items.push({ id: "w", at: [WALL_PEDESTAL.c0 + 0.6, WALL_PEDESTAL.r0 + 0.4, 0.4], dx: -60, dy: 44, ring: fixed ? "var(--success-text)" : "var(--warning-text)", factory: [fixed ? "ONLY ONE FILE CAN HOLD THAT DAY" : "EVERY FILE SPANS EVERY DAY", "ONE DAY OF ORDERS"], technical: [FILTER_SQL, "min and max of order_date per file"] });
  }
  return (
    <>
      <World>
        <BranchTree st={STATION} branch="scan-bound" p={p} />
        <ScanScene cause={cause} fixed={fixed} />
      </World>
      <AnchoredPlates station={STATION} items={items} />
      <Screen>
        <ProfileCard p={p} highlight="scan-bound" />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { cause, fixed, v } = useCase();
  const set = useTriage((s) => s.set);
  // Reset wipes the step's slice, so set the choices after it.
  const restart = (patch: { cause?: ScanCause; fixed3?: boolean } = {}) => {
    const cur = useTriage.getState();
    player.reset();
    set({ cause: cur.cause, fixed3: cur.fixed3, ...patch });
    player.play();
  };
  const showMe = () => {
    restart({ cause: "small", fixed3: false });
    schedule(() => restart({ fixed3: true }), END + 300);
    schedule(() => restart({ cause: "layout", fixed3: false }), (END + 300) * 2);
    schedule(() => restart({ fixed3: true }), (END + 300) * 3);
  };
  return (
    <>
      <MiniOverlay label="Files read" value={`${fmtCount(v.files)} of ${fmtCount(v.total)}`} />
      <ControlsOverlay>
        <ControlSegmented<ScanCause> label="Cause" value={cause} onChange={(c) => restart({ cause: c, fixed3: false })} options={CAUSES} />
        <ControlSegmented<FixChoice> label="Fix" value={fixed ? "after" : "before"} onChange={(f) => restart({ fixed3: f === "after" })} options={FIX} />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { cause, fixed, v, p } = useCase();
  const small = cause === "small";
  const facts: Fact[] = [
    { id: "files", label: "Files read", value: `${fmtCount(v.files)} of ${fmtCount(v.total)}`, sub: small ? "illustrative scenario: change files landed every minute" : `illustrative table of ${SKIP_FILES} files`, better: "lower" },
    { id: "pruned", label: "Files pruned", value: fmtCount(v.total - v.files), sub: small ? "compaction removes opens, it does not prune" : "skipped by min and max, never opened", better: "higher" },
    { id: "bytes", label: "Bytes read", value: fmtBytes(v.bytes), sub: small ? "the same bytes: the cost is the opens" : "illustrative", better: "lower" },
    { id: "scan", label: small ? "Read latency (modelled)" : "Scan time (modelled)", value: fmtMs(p.ms.scan), sub: small ? `profile ${p.basis}: 11.01 run` : "modelled from the files and bytes" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: small ? `● The query lists and opens ${fmtCount(SMALL_SCAN.files)} files: one round trip each` : `● The query filters ${FILTER_SQL.replace("WHERE ", "")}` },
    { at: fixed && small ? SCAN_TL.press : undefined, line: "● OPTIMIZE packs the tiny files into right-sized ones" },
    { at: fixed && small ? SCAN_TL.pressed : undefined, line: `✓ ${fmtCount(SMALL_SCAN.filesAfter)} files left to open (modelled latency ${fmtMs(SMALL_SCAN.after.totalMs)})` },
    { at: !small ? SCAN_TL.read : undefined, line: fixed ? `✓ Statistics rule out ${fmtCount(v.total - v.files)} of ${fmtCount(v.total)} files: ${fmtCount(v.files)} is read` : `▲ Every file spans every date: ${fmtCount(v.files)} of ${fmtCount(v.total)} are read` },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} />;
}

export const step3: StepDef = {
  station: STATION,
  zone: "Scan",
  script: {
    duration: END,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "query", label: "Query", at: 0 },
      { id: "fix", label: "Fix", at: SCAN_TL.press },
      { id: "read", label: "Read", at: SCAN_TL.read },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["envelope", "compaction-press", "packing-slip", "crate"]), context: [] },
  realNames: REAL_NAMES[3],
};
