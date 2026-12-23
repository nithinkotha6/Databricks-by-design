"use client";

import { PredictCard } from "@/components/cards/ActionCards";
import { Slider } from "@/components/ui/Slider";
import { InlineMarkdown } from "@/components/ui/RichText";
import type { Fact } from "@/components/metrics/Facts";
import { usePassed, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { Callout } from "@/sim/primitives/plates";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { TIMELINE, timelineC } from "../change-desk";
import { AFTER_TWO, answering, cityOf, fabOf, FAB, ST, STOPS, under, verSlot } from "./model";
import { DeskCard, Others, RangesCard, VersionCard } from "./parts";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { useScd } from "./store";

/* Step 6 · Predict: which row answers "as of March 1"? Then drag the date to ask other days. */

/** The story starts after the Predict gate, so the learner answers before anything lights up. */
const P = 900;
const T = { reveal: P + 500, end: P + 1400 } as const;
const CORRECT = "1";
const ROWS = fabOf(AFTER_TWO(true));

function Scene() {
  const stop = useScd((s) => s.stop6);
  const shown = usePassed([T.reveal]) > 0;
  const date = STOPS[stop];
  const hit = answering(AFTER_TWO(true), date);
  const items: PlateItem[] = [
    { id: "asked", at: [timelineC(date), TIMELINE.r, 0.1], dx: 60, dy: 70, ring: "var(--info-text)", factory: [`ASKED: ${date}`], technical: [`as of ${date}`] },
    ...(shown
      ? hit.map((row) => {
          const i = ROWS.findIndex((x) => x.valid_from === row.valid_from);
          const [c, r] = verSlot(i);
          return { id: `ans-${row.valid_from}`, at: [c, r, 0.8], ...under(i), ring: "var(--success-text)", factory: ["THIS CARD ANSWERS", cityOf(row.address).toUpperCase()], technical: [`${row.valid_from} ≤ ${date}`, `${date} < ${row.valid_to ?? "open"}`] } satisfies PlateItem;
        })
      : []),
  ];
  return (
    <>
      <World>
        <Others except={[FAB]} />
        <DeskCard id={FAB} name="Fabrikam" value={cityOf(ROWS[3].address)} />
        {ROWS.map((row, i) => (
          <VersionCard key={row.valid_from} slot={i} row={row} ring={shown && hit.includes(row)} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Callout rect={[28, 164, 380, 326]} show={shown}>
          <RangesCard rows={AFTER_TWO(true)} date={date} />
        </Callout>
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const stop = useScd((s) => s.stop6);
  const set = useScd((s) => s.set);
  // Reset wipes the step's slice, so set the date after it; a locked-in answer stays locked.
  const again = () => {
    player.reset();
    set({ stop6: stop });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Asked" value={`as of ${STOPS[stop]}`} />
      <ControlsOverlay>
        <Slider label="As of" value={stop} min={0} max={STOPS.length - 1} step={1} onChange={(v) => set({ stop6: v })} format={(v) => STOPS[v]} disabled={!predictLocked} />
        <ControlButton onClick={again} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const stop = useScd((s) => s.stop6);
  const shown = usePassed([T.reveal]) > 0;
  const date = STOPS[stop];
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const hit = answering(AFTER_TWO(true), date);
  const facts: Fact[] = [
    { id: "versions", label: "Versions of Fabrikam", value: ROWS.length, sub: "one row each" },
    { id: "current", label: "Rows with is_current = true", value: 1, sub: "answers “now” only" },
    { id: "count", label: `Rows that answer ${date}`, value: shown ? hit.length : "—", sub: shown ? "valid_from ≤ date < valid_to" : "after you answer", live: predictLocked && !shown },
    { id: "answer", label: "The address then", value: shown ? (hit[0] ? cityOf(hit[0].address) : "none") : "—", sub: shown ? (hit[0] ? `valid ${hit[0].valid_from} to ${hit[0].valid_to ?? "now"}` : "before the first row") : "after you answer" },
  ];
  const log = useTimedLog("s6", [
    { at: P + 1, line: PANELS[6].log[0] },
    { at: P + 2, line: PANELS[6].log[1] },
    { at: T.reveal, line: shown && hit[0] ? `✓ One row answers ${date}: ${hit[0].address}` : PANELS[6].log[2] },
  ]);
  return (
    <MigPanel
      specs={PANELS}
      n={6}
      facts={facts}
      log={log}
      action={
        <div className="flex flex-col gap-4">
          <PredictCard question={p.question} options={p.options} correctId={CORRECT} reveal={<InlineMarkdown text={reveal} />} onLockIn={lockPredict} />
          {predictLocked && <p className="type-body-l text-text-primary">{STEP6_AFTER}</p>}
        </div>
      }
    />
  );
}

export const step6: StepDef = {
  station: ST,
  zone: "As of",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "answer", label: "Answer", at: T.reveal },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["history-card", "history-drawer", "record"]), context: [] },
  realNames: REAL_NAMES[6],
};
