"use client";

import { useSim } from "@/sim/context";
import { World } from "@/sim/Stage";
import { PredictCard } from "@/components/cards/ActionCards";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { FileEnvelope, SchemaCard } from "../receiving-docks/parts";
import { STORY } from "../repair-bay";
import { CORRECT_3, PANELS, REAL_NAMES } from "./panels";
import { CARD_AT, DOCK_VIEW, FILE_AT } from "./world";

/* Step 3 · Predict: five files landed between 00:10 and 00:50. The answer shows which one stopped the stream and why. */

const ST = DOCK_VIEW;
const P = 1000;
const END = 3400;
const CLOCKS = ["00:10", "00:20", "00:30", "00:42", "00:50"] as const;

function Scene() {
  const { predictLocked } = useLessonRuntime();
  const items: PlateItem[] = [
    ...CLOCKS.map((c, i) => ({ id: `f${i}`, at: [FILE_AT(i)[0], FILE_AT(i)[1], 0.3] as const, dx: -16, dy: -16, factory: [c], technical: [`file ${i + 1} · ${c}`] })),
    ...(predictLocked
      ? [
          { id: "new", at: [FILE_AT(3)[0], FILE_AT(3)[1], 0.3] as const, dx: -30, dy: -80, ring: "var(--warning-text)", factory: ["FIRST FILE WITH", `A NEW COLUMN: ${STORY.newColumn.toUpperCase()}`], technical: [`${STORY.newColumn} is not in schema v0`, "the stream stops here"] },
          { id: "cards", at: [CARD_AT(0)[0] + 0.6, CARD_AT(0)[1], 0.8] as const, dx: 20, dy: -40, factory: ["V1 IS FILED,", "THE STREAM STILL HOLDS V0"], technical: ["_schemas/1 written", "the running stream holds v0"] },
        ]
      : []),
  ];
  return (
    <>
      <World>
        {CLOCKS.map((c, i) => (
          <FileEnvelope key={c} c={FILE_AT(i)[0]} r={FILE_AT(i)[1]} format="json" state={i < 3 ? "checked" : "waiting"} />
        ))}
        {predictLocked && (
          <>
            <SchemaCard c={CARD_AT(0)[0]} r={CARD_AT(0)[1]} version={0} state="superseded" />
            <SchemaCard c={CARD_AT(1)[0]} r={CARD_AT(1)[1]} version={1} state="current" />
          </>
        )}
      </World>
      <AnchoredPlates station={ST} items={items} />
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  return (
    <>
      <MiniOverlay label="Stream" value={predictLocked ? `stopped at ${STORY.streamStopped}` : "stopped: why?"} />
      <ControlsOverlay>
        <ControlButton
          onClick={() => {
            player.reset();
            player.play();
          }}
          disabled={!predictLocked}
          title={predictLocked ? undefined : "Lock in an answer first"}
        >
          Replay
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const p = predictOf(PANELS[3]);
  const reveal = PANELS[3].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const facts: Fact[] = [
    { id: "files", label: "Files landed", value: 5, unit: "files", sub: "00:10 to 00:50 (illustrative)" },
    { id: "ok", label: "Matched the schema", value: "3 of 5", sub: "the files before 00:42" },
    { id: "cause", label: "Cause", value: predictLocked ? "New column" : "—", sub: predictLocked ? STORY.newColumn : "your answer decides what we show", live: !predictLocked },
    { id: "stopped", label: "Stream stopped", value: STORY.streamStopped, sub: "illustrative" },
  ];
  const log = useTimedLog("s3", [
    { at: 1, line: "● Five files landed in the night" },
    { at: P + 1, line: `✓ The source added ${STORY.newColumn} at ${STORY.schemaChange}` },
    { at: P + 600, line: "▲ Schema v1 is filed; the stream still holds v0" },
  ]);
  return <MigPanel specs={PANELS} n={3} facts={facts} log={log} action={<PredictCard question={p.question} options={p.options} correctId={CORRECT_3} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />} />;
}

export const step3: StepDef = {
  station: ST,
  zone: "Dock",
  predictGate: "predict",
  script: {
    duration: END,
    speeds: [1, 2],
    beats: [
      { id: "files", label: "Files landed", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "reveal", label: "The cause", at: P + 1 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["receiving-dock", "schema-card", "envelope"]), context: [] },
  realNames: REAL_NAMES[3],
};
