"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { InspectDrawer } from "@/components/lesson/InspectDrawer";
import { InspectCard } from "@/components/cards/ActionCards";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { useLessonSessionStore } from "@/stores/lesson-session";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { DeskBase, fileAt, FILE_COUNT, pageAt, TargetBase, usePassedEach, viewOf, type FileSpec, type Layout } from "../change-desk";
import { LAST_VERSION } from "../ledger-room/story";
import { s9Round } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { errorTab, lateTab, realCommitTab, storyTab } from "./drawer";
import { useMerge } from "./store";

/* Step 9 · Inspect — the MERGE commit's operationMetrics (the real captured commit, and our story's modelled numbers) and a files-touched counter (modelled): a selective join keeps rewrites small. */

const ST = viewOf({ c0: 20, c1: 43.5, r0: 2, r1: 10.5, h: 0 }, 110, 350);
const T = { go: 700, touch: 1500, rewrite: 2700, seal: 3500, end: 4600 } as const;
const OPTIONS: Array<{ value: Layout; label: string }> = [
  { value: "clustered", label: "Clustered" },
  { value: "scattered", label: "Scattered" },
];
const open = () => useLessonSessionStore.getState().setDrawerOpen(true);
const NEXT = LAST_VERSION + 1;
const OLD_PAGES = [LAST_VERSION - 2, LAST_VERSION - 1, LAST_VERSION];

function useRun() {
  const layout = useMerge((s) => s.layout);
  const round = s9Round(layout);
  const [go, touched, rewritten, sealed] = usePassedEach([T.go, T.touch, T.rewrite, T.seal]);
  return { layout, round, r: round.result, go, touched, rewritten, sealed };
}

function Scene() {
  const { round, r, go, touched, rewritten, sealed } = useRun();
  const added = r.metrics.numTargetFilesAdded;
  const files: FileSpec[] = [
    ...Array.from({ length: FILE_COUNT }, (_, i): FileSpec => ({ i, state: r.touchedFiles.includes(i) ? (rewritten ? "ghost" : touched ? "touched" : "live") : "live" })),
    ...(rewritten ? Array.from({ length: added }, (_, k): FileSpec => ({ i: FILE_COUNT + k, state: sealed ? "live" : "new" })) : []),
  ];
  const [fc, fr] = fileAt(r.touchedFiles[0] ?? 0);
  const [uc, ur] = fileAt([0, 1, 2].find((i) => !r.touchedFiles.includes(i)) ?? 0);
  const page = pageAt(0);
  const items: PlateItem[] = [
    ...(touched && !rewritten ? [{ id: "hit", at: [fc + 0.6, fr + 0.6, 1.6] as const, dx: 10, dy: -50, ring: "var(--info-text)", factory: [`${r.touchedFiles.length} OF ${FILE_COUNT} FILES HOLD A MATCH`], technical: ["files with a matched row", "modelled"] } satisfies PlateItem] : []),
    ...(rewritten && r.touchedFiles.length < FILE_COUNT ? [{ id: "left", at: [uc + 0.6, ur + 0.6, 1.6] as const, dx: 10, dy: -50, ring: "var(--skipped-text)", factory: [`${FILE_COUNT - r.touchedFiles.length} FILES LEFT ALONE`], technical: ["no matched row", "not rewritten"] } satisfies PlateItem] : []),
    ...(sealed ? [{ id: "page", at: [page[0] + 0.4, page[1] + 0.4, 0.4] as const, dx: -30, dy: 50, ring: "var(--success-text)", factory: [`ONE COMMIT: v${NEXT}`], technical: ["operation MERGE", "constructed, not a real version"] } satisfies PlateItem] : []),
  ];
  return (
    <>
      <World>
        <DeskBase belt="running" state={go && !sealed ? "matching" : "idle"} inTray={go && !rewritten ? Math.min(round.batch.length, 4) : 0} outTray={sealed ? 1 : 0} slots={false} />
        <TargetBase belt="running" files={files} pages={[...OLD_PAGES, ...(sealed ? [NEXT] : [])]} />
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { layout, r, touched, rewritten } = useRun();
  const set = useMerge((s) => s.set);
  const restart = (choice: Layout) => {
    player.reset();
    set({ layout: choice });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Files touched · modelled" value={touched ? `${r.touchedFiles.length} of ${FILE_COUNT}` : rewritten ? "" : "—"} />
      <ControlsOverlay>
        <ControlSegmented<Layout> label="What-if · Rows are" value={layout} onChange={restart} options={OPTIONS} />
        <ControlButton onClick={() => restart(layout)}>Run it again</ControlButton>
        <ShowMeLink onClick={open}>Open the commit</ShowMeLink>
      </ControlsOverlay>
      <InspectDrawer title="The MERGE commit: operation metrics" tabs={[realCommitTab(), storyTab(layout), lateTab(), errorTab()]} />
    </>
  );
}

function Panel() {
  const { layout, r, rewritten, sealed } = useRun();
  const m = r.metrics;
  const facts: Fact[] = [
    { id: "ins", label: "Rows inserted", value: sealed ? m.numTargetRowsInserted : "—", sub: "numTargetRowsInserted (modelled)" },
    { id: "upd", label: "Rows updated · deleted", value: sealed ? `${m.numTargetRowsUpdated} · ${m.numTargetRowsDeleted}` : "—", sub: "numTargetRowsUpdated · numTargetRowsDeleted (modelled)" },
    { id: "files", label: "Files removed · added", value: sealed ? `${m.numTargetFilesRemoved} · ${m.numTargetFilesAdded}` : "—", sub: layout === "clustered" ? "matched rows share one file (modelled)" : "matched rows sit in every file (modelled)", better: "lower", live: rewritten && !sealed },
    { id: "out", label: "Rows written", value: sealed ? m.numOutputRows : "—", unit: "rows", sub: "numOutputRows (modelled)", better: "lower" },
  ];
  const log = useTimedLog("s9", [
    { at: T.go, line: "● The desk runs one MERGE for the four slips" },
    { at: T.touch, line: `● ${r.touchedFiles.length} of ${FILE_COUNT} files hold a matched row` },
    { at: T.rewrite, line: "● Those files are rewritten; the others are left alone" },
    { at: T.seal, line: `✓ Commit v${NEXT} sealed with its operationMetrics (constructed)` },
  ]);
  return <MigPanel specs={PANELS} n={9} facts={facts} log={log} action={<InspectCard label="Open the commit" onOpen={open} />} />;
}

export const step9: StepDef = {
  station: ST,
  zone: "Table",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "merge", label: "MERGE", at: T.go },
      { id: "touch", label: "Files touched", at: T.touch },
      { id: "rewrite", label: "Rewritten", at: T.rewrite },
      { id: "seal", label: "Commit", at: T.seal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["reconciliation-desk", "table-bay", "crate", "ledger-page"]), context: [] },
  realNames: REAL_NAMES[9],
};
