"use client";

import { useMemo } from "react";
import { useSim } from "@/sim/context";
import { Screen, World } from "@/sim/Stage";
import { ControlSegmented, ShowMeLink } from "@/components/lesson/SceneOverlays";
import type { Fact } from "@/components/metrics/Facts";
import type { StepDef } from "../types";
import { AnchoredPlates, ControlButton, ControlsOverlay, legendFromDictionary, MiniOverlay, useTimedLog, type PlateItem } from "../kit";
import { useSchedule } from "../ledger-room/hooks";
import { MigPanel } from "../migration/panel";
import { Timeline } from "./chart";
import { BATCH, planFallback } from "./fallback";
import { fmtX, pct, STAGES, TRANSITION, type Expr, type Where } from "./model";
import { PANELS, REAL_NAMES } from "./panels";
import { BayGlow, BayTint, HandoffPlate, LineBots, LineTray, Rider, Row, Strip } from "./parts";
import { usePhoton } from "./store";
import { BELT_R, bayOf, ST, TRAY_C } from "./world";

/* Step 5 · Break it — a Python UDF or an unsupported expression: one batch crosses the Photon line; at the first station Photon cannot run, the
 * handoff plate turns it back into rows and the classic bots take over. The timeline is modelled. */

const T = { end: 9800 } as const;

function useBreak() {
  const expr = usePhoton((s) => s.expr);
  const where = usePhoton((s) => s.where);
  const run = useMemo(() => planFallback(expr, where), [expr, where]);
  return { expr, where, run };
}

const WHAT: Record<Expr, string> = { builtin: "Built-in functions", udf: "Python UDF", unsupported: "Unsupported expression" };

function Scene() {
  const { expr, run } = useBreak();
  const fb = run.b.transitionAt;
  const kinds = STAGES.map((_, j) => (fb !== null && j >= fb ? ("worker" as const) : ("photon" as const)));
  const items: PlateItem[] = [];
  if (fb !== null && run.plate) {
    items.push({
      id: "plate",
      at: [run.plate.c, BELT_R.photon, 0.4],
      dx: 14,
      dy: -30,
      ring: "var(--warning-text)",
      factory: ["HANDOFF PLATE", expr === "udf" ? "PYTHON UDF → CLASSIC BOTS" : "UNSUPPORTED → CLASSIC BOTS"],
      technical: [WHAT[expr], "Photon → classic transition"],
    });
  } else {
    items.push({ id: "ok", at: [TRAY_C, BELT_R.photon, 0.35], dx: -150, dy: 58, ring: "var(--success-text)", factory: ["ALL BUILT IN", "STAYS ON PHOTON"], technical: ["Built-in functions", "no fallback"] });
  }
  return (
    <>
      <World>
        {STAGES.map((_, j) => (
          <g key={j}>
            {fb !== null && j >= fb && <BayTint f={bayOf("photon", j)} />}
            <BayGlow f={bayOf("photon", j)} windows={[run.windows[j]]} tone={fb !== null && j >= fb ? "classic" : "photon"} />
          </g>
        ))}
        <LineBots line="classic" kind="worker" />
        {run.plate && <HandoffPlate c={run.plate.c} r={BELT_R.photon} />}
        <Rider at={run.strip.at} cs={run.strip.cs} r={BELT_R.photon}>
          <Strip n={BATCH} />
        </Rider>
        {run.rows.map((p, i) => (
          <Rider key={i} at={p.at} cs={p.cs} r={BELT_R.photon}>
            <Row />
          </Rider>
        ))}
        <LineBots line="photon" kind="photon" kinds={kinds} />
        <LineTray line="photon" lands={run.lands} total={BATCH} />
      </World>
      <AnchoredPlates station={ST} items={items} />
      <Screen>
        <Timeline run={run} />
      </Screen>
    </>
  );
}

function Overlays() {
  const { player } = useSim();
  const schedule = useSchedule();
  const { expr, where, run } = useBreak();
  const set = usePhoton((s) => s.set);
  const restart = (patch: { expr?: Expr; where?: Where } = {}) => {
    const next = { expr, where, ...patch };
    player.reset();
    set(next);
    player.play();
  };
  const showMe = () => {
    restart({ expr: "udf", where: "early" });
    schedule(() => restart({ expr: "builtin" }), T.end - 600);
  };
  return (
    <>
      <MiniOverlay label="Time · modelled" value={`${run.b.total.toFixed(0)} of 100 · ${fmtX(run.b.speedup)}`} />
      <ControlsOverlay>
        <ControlSegmented<Expr>
          label="In the Project"
          value={expr}
          onChange={(v) => restart({ expr: v })}
          options={[
            { value: "builtin", label: "Built-in" },
            { value: "udf", label: "Python UDF" },
            { value: "unsupported", label: "Unsupported" },
          ]}
        />
        <ControlSegmented<Where>
          label="Where it sits"
          value={where}
          onChange={(v) => restart({ where: v })}
          options={[
            { value: "early", label: "Early" },
            { value: "late", label: "Late" },
          ]}
        />
        <ControlButton onClick={() => restart()}>Run it again</ControlButton>
        <ShowMeLink onClick={showMe} />
      </ControlsOverlay>
    </>
  );
}

function Panel() {
  const { expr, where, run } = useBreak();
  const b = run.b;
  const fb = b.transitionAt;
  const onPhoton = fb === null ? STAGES.length : fb;
  const facts: Fact[] = [
    { id: "time", label: "Time vs classic · modelled", value: b.total.toFixed(0), unit: "of 100", sub: `${fmtX(b.speedup)} faster than classic`, better: "lower" },
    { id: "share", label: "Task time on Photon · modelled", value: pct(b.photonShare), sub: "what the query profile's Execution Details reports", better: "higher" },
    { id: "trans", label: "Transition · modelled", value: fb === null ? "None" : `${TRANSITION} of 100`, sub: fb === null ? "nothing falls back" : "columns turned back into rows" },
    { id: "stages", label: "Stations on Photon", value: `${onPhoton} of ${STAGES.length}`, sub: fb === null ? "the whole line" : `${where === "early" ? "the Project" : "the Aggregate"} and above run classic` },
  ];
  const log = useTimedLog("s5", [
    { at: 1, line: `● A batch of ${BATCH} values enters the Photon line` },
    { at: run.stageEnd[0], line: "● Scan done on Photon" },
    { at: run.plate?.from, line: `▲ ${WHAT[expr]}: Photon cannot run it. Handoff to the classic line` },
    { at: fb === null ? undefined : run.stageEnd[fb], line: `● ${STAGES[fb ?? 0].name} runs on the classic engine` },
    { at: run.end, line: fb === null ? "✓ Everything stayed on Photon (modelled)" : `✓ Done: ${b.total.toFixed(0)} of 100 (modelled), not ${(100 / 3).toFixed(0)}` },
  ]);
  return <MigPanel specs={PANELS} n={5} facts={facts} log={log} />;
}

export const step5: StepDef = {
  station: ST,
  zone: "Break it",
  script: {
    duration: T.end,
    speeds: [0.5, 1, 2],
    beats: [
      { id: "enter", label: "Enter", at: 0 },
      { id: "scan", label: "Scan", at: 700 },
      { id: "fallback", label: "Fallback", at: 3300 },
    ],
  },
  Scene,
  Overlays,
  Panel,
  legend: { focal: legendFromDictionary(["handoff-plate", "vector-strip", "record", "photon-bot", "worker-bot"]), context: [] },
  realNames: REAL_NAMES[5],
};
