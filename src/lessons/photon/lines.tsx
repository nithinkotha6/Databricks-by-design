"use client";

import { useMemo } from "react";
import { useTransform } from "framer-motion";
import { useT } from "@/sim/context";
import { BayGlow, LineBots, LineTray, PauseLight, Rider, Row, Strip } from "./parts";
import { doneAt, planRun, timeAtC, type Engine, type Run } from "./model";
import { BAYS, BELT_R, bayOf, type LineId } from "./world";

/* Steps 1-4: the race. Two lines are fed the same values; each line's run (model.ts `planRun`) says where every row or batch is at every
 * moment. This draws it: workstation lights while an item passes, the bots, the items, the result tray, and the GC light. */

/** Scene ms during which an item is beside workstation j of a line. */
const windowsOf = (line: LineId, j: number, run: Run): Array<[number, number]> => {
  const f = bayOf(line, j);
  return run.items.map((it) => [timeAtC(it, f.c0 - 0.2), timeAtC(it, f.c1 + 0.2)]);
};

export const landsOf = (run: Run) => run.items.map((i) => ({ t: i.arrive, values: i.values }));

export function LineGlows({ line, run }: { line: LineId; run: Run }) {
  return (
    <>
      {BAYS[line].map((_, j) => (
        <BayGlow key={j} f={bayOf(line, j)} windows={windowsOf(line, j, run)} tone={run.engine === "photon" ? "photon" : "classic"} />
      ))}
    </>
  );
}

export function LineItems({ line, run, hover = true }: { line: LineId; run: Run; hover?: boolean }) {
  return (
    <>
      {run.items.map((it) => (
        <Rider key={it.id} at={it.at} cs={it.cs} r={BELT_R[line]}>
          {it.kind === "strip" ? <Strip n={it.values} simd={run.simd} hover={hover} /> : <Row hover={hover} />}
        </Rider>
      ))}
    </>
  );
}

/** Both lines, back to front: the classic line (worker bots, rows) and the Photon line (Photon bots, column batches; or worker bots and rows when its run is classic). */
export function Race({ classic, photon }: { classic: Run; photon: Run }) {
  const photonBots = photon.engine === "photon";
  return (
    <>
      <LineGlows line="classic" run={classic} />
      <LineBots line="classic" kind="worker" />
      <LineItems line="classic" run={classic} />
      <LineTray line="classic" lands={landsOf(classic)} />
      {classic.pauses.length > 0 && <PauseLight pauses={classic.pauses} />}
      <LineGlows line="photon" run={photon} />
      <LineItems line="photon" run={photon} />
      <LineBots line="photon" kind={photonBots ? "photon" : "worker"} />
      <LineTray line="photon" lands={landsOf(photon)} />
    </>
  );
}

/** The two runs of a race: the classic line (rows; paused by garbage collection when `gc`) and the front line (`frontEngine`: Photon batches of `batch`, or classic rows). */
export function useRaceRuns({ batch, simd, gc, frontEngine = "photon" }: { batch: number; simd: number; gc: boolean; frontEngine?: Engine }) {
  return useMemo(
    () => ({
      classic: planRun({ engine: "classic", batch: 1, simd: 1, gc }),
      front: planRun({ engine: frontEngine, batch, simd, gc: false }),
    }),
    [batch, simd, gc, frontEngine],
  );
}

/** "Classic 12 · Front 8": values landed in each tray as the playhead runs. */
export function useDoneText(classic: Run, front: Run) {
  const t = useT();
  return useTransform(t, (v) => `Classic ${doneAt(classic, v)} · Front ${doneAt(front, v)}`);
}
