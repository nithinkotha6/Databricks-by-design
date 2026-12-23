"use client";

import { motion } from "framer-motion";
import { PredictCard } from "@/components/cards/ActionCards";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import { InlineMarkdown } from "@/components/ui/RichText";
import { useGate, useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import type { StepDef } from "../types";
import { useLessonRuntime } from "../runtime";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, predictOf, useTimedLog, type PlateItem } from "../kit";
import { MigPanel } from "../migration/panel";
import { clock, frameAt, RAIL, usePassedEach, WATERMARK_R } from "../conveyor-hall";
import { Board, cOf, Provenance, Rec } from "./board";
import { ST, winCols } from "./common";
import { counts, DEFAULT_DELAY, DELAY_STOPS, eventOf, filesOf, FROM_REAL, totals, wmAfterFile } from "./data";
import { PANELS, REAL_NAMES, STEP6_AFTER } from "./panels";
import { useWm } from "./store";

/* Step 6 · Predict — is this late event counted or dropped? The three late orders of the captured batch B4; the rule (window end above the watermark) decides. Other delays are modelled. */

const P = 900;
const T = { v: [P + 700, P + 1000, P + 1300], end: P + 3200 } as const;
const BACK = filesOf(0, 1);
const LATE = ["#207", "#208", "#209"].map(eventOf);
const CORRECT = "0";
const ASKED = eventOf("#208");
const STOPS = [1, 2, 3];

function useRun() {
  const idx = useWm((s) => s.delay6);
  const delay = DELAY_STOPS[idx];
  const wm = wmAfterFile(1, delay);
  const fated = usePassedEach([...T.v]);
  const verdicts = LATE.map((e) => counts(e.winEnd, wm));
  const base = totals(BACK);
  const open = new Map([...base].filter(([s]) => s + 10 > wm));
  LATE.forEach((e, i) => {
    if (fated[i] && verdicts[i] === "counted") open.set(e.winStart, (open.get(e.winStart) ?? 0) + 1);
  });
  const final = [0, 10, 20].filter((s) => s + 10 <= wm);
  const dropped = LATE.filter((_, i) => fated[i] && verdicts[i] === "dropped").length;
  return { idx, delay, wm, fated, verdicts, open, final, base, dropped };
}

function Scene() {
  const { waiting } = useGate("predict");
  const { delay, wm, fated, verdicts, open, final, base, dropped } = useRun();
  const [rx, ry] = frameAt(ST, cOf(ASKED.min), RAIL.r, 0.3);
  const items: PlateItem[] = [
    { id: "wm", at: [cOf(wm), WATERMARK_R[1], 0.2], dx: 80, dy: 30, factory: [`WATERMARK ${clock(wm)}`, "BATCH B4"], technical: [`eventTime.watermark ${clock(wm)}`, "batch B4"] },
    ...LATE.flatMap((e, i) =>
      fated[i]
        ? [
            {
              id: e.tag,
              at: [cOf(e.min), RAIL.r, 0.3],
              dx: [-190, -60, 50][i],
              dy: [70, 118, 70][i],
              ring: verdicts[i] === "counted" ? "var(--success-text)" : "var(--danger-text)",
              factory: [`${clock(e.min)}: ${verdicts[i].toUpperCase()}`, `WINDOW ENDS ${clock(e.winEnd)}`],
              technical: [`window end ${clock(e.winEnd)} ${e.winEnd > wm ? ">" : "≤"} wm ${clock(wm)}`, verdicts[i]],
            } satisfies PlateItem,
          ]
        : [],
    ),
  ];
  const bands = [0, 10, 20].map((s) => ({ w: { startMin: s, endMin: s + 10 }, state: final.includes(s) ? ("emitted" as const) : ("open" as const), count: base.get(s), ring: s === ASKED.winStart }));
  return (
    <>
      <World>
        <Board bands={bands} tally={winCols(open)} tallyState={final.length ? "trimmed" : "growing"} tallyTitle="STATE STORE" watermark={wm} watermarkLabel={`WM ${clock(wm)}`} late={dropped} />
        {BACK.map((e, i) => (
          <Rec key={e.tag} e={e} t0={i * 20} />
        ))}
        {LATE.map((e, i) => (
          <Rec key={e.tag} e={e} t0={100 + i * 100} tv={T.v[i]} verdict={verdicts[i]} />
        ))}
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        {/* Predict freezes and dims the scene, except the order in question, which holds a slow pulse (Visual Bible 7.5) */}
        <motion.g initial={false} animate={{ opacity: waiting ? 1 : 0 }} pointerEvents="none">
          <mask id="lf-wm6-veil">
            <rect x={-2000} y={-2000} width={5000} height={5000} fill="white" />
            <ellipse cx={rx} cy={ry} rx={46} ry={34} fill="black" />
          </mask>
          <rect x={-2000} y={-2000} width={5000} height={5000} fill="var(--bg-scene)" opacity={0.4} mask="url(#lf-wm6-veil)" />
          <motion.ellipse cx={rx} cy={ry} rx={46} ry={34} fill="none" stroke="var(--ink)" strokeWidth={1.5} animate={waiting ? { opacity: [0.3, 0.9, 0.3] } : { opacity: 0 }} transition={waiting ? { duration: 1.6, repeat: Infinity } : undefined} />
        </motion.g>
      </Screen>
      <Provenance>{delay === DEFAULT_DELAY ? `${FROM_REAL}: batch B4, watermark 10:18` : "Modelled: another delay on the same real orders. 10 minutes is the real run"}</Provenance>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const { predictLocked } = useLessonRuntime();
  const { idx, dropped, fated } = useRun();
  const set = useWm((s) => s.set);
  // Reset wipes the step's slice, so set the delay after it; a locked-in answer stays locked.
  const restart = (i: number) => {
    player.reset();
    set({ delay6: i });
    player.play();
  };
  return (
    <>
      <MiniOverlay label="Late orders dropped" value={fated[2] ? `${dropped} of 3` : "—"} />
      <ControlsOverlay>
        {predictLocked && (
          <ControlSegmented<string>
            label="What-if · Allowed delay"
            value={String(idx)}
            onChange={(v) => restart(Number(v))}
            options={STOPS.map((i) => ({ value: String(i), label: `${DELAY_STOPS[i]} min` }))}
          />
        )}
        <ControlButton onClick={() => restart(idx)} disabled={!predictLocked} title={predictLocked ? undefined : "Lock in an answer first"}>
          Run it again
        </ControlButton>
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { lockPredict, predictLocked } = useLessonRuntime();
  const { delay, wm, fated, verdicts } = useRun();
  const p = predictOf(PANELS[6]);
  const reveal = PANELS[6].blocks.find((b) => b[0] === "reveal")?.[1] ?? "";
  const facts: Fact[] = [
    ...LATE.map((e, i) => ({
      id: e.tag,
      label: `${e.tag} · stamped ${clock(e.min)}`,
      value: fated[i] ? verdicts[i] : "—",
      sub: `window ${clock(e.winStart)}-${clock(e.winEnd)} ends ${e.winEnd > wm ? "above" : "at or below"} ${clock(wm)}`,
      live: !fated[i] && predictLocked,
    })),
    { id: "wm", label: "Watermark in B4", value: clock(wm), sub: delay === DEFAULT_DELAY ? "captured: latest 10:28 − 10 min" : `modelled: 10:28 − ${delay} min` },
  ];
  const log = useTimedLog("s6", [
    { at: P + 1, line: `● B4 arrives: three late orders, watermark ${clock(wm)}` },
    ...LATE.map((e, i) => ({
      at: T.v[i],
      line: `${verdicts[i] === "counted" ? "✓" : "✕"} ${clock(e.min)}: window ends ${clock(e.winEnd)}, ${e.winEnd > wm ? "above" : "at or below"} the watermark: ${verdicts[i]}`,
    })),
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
  zone: "Late events",
  predictGate: "predict",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "ready", label: "Ready", at: 0 },
      { id: "predict", label: "Predict", at: P, gate: "predict" },
      { id: "verdicts", label: "Verdicts", at: T.v[0] },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["watermark-line", "window-band", "late-chute", "record"]), context: [] },
  realNames: REAL_NAMES[6],
};
