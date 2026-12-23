"use client";

import { PatternsBase, kappaBackfill, rankPatterns, triggerFor, type PatternId } from "../campus-blueprint";
import { useLessonRuntime } from "../runtime";
import { fmtUsd, lambdaReport, driftView } from "./model";
import { useBsp } from "./store";

/*
 * The base world, drawn once under every step: the three blueprint bays of the Campus Blueprint lot. It follows the step number and the store only (the numbers on the cards, the
 * trigger on the lakehouse's gate, a ring on the best fit); trays riding the belts are each step's own Scene. Steps 2 to 6 look at one bay and draw only that one.
 */

const ONE: Record<number, PatternId> = { 2: "lambda", 3: "lambda", 4: "kappa", 5: "lakehouse", 6: "lakehouse" };

export function Base({ n }: { n: number }) {
  const wLatency = useBsp((s) => s.wLatency);
  const wCost = useBsp((s) => s.wCost);
  const wComplexity = useBsp((s) => s.wComplexity);
  const trig1 = useBsp((s) => s.trig1);
  const hour = useBsp((s) => s.hour);
  const view2 = useBsp((s) => s.view2);
  const days = useBsp((s) => s.days);
  const together = useBsp((s) => s.together);
  const trig5 = useBsp((s) => s.trig5);
  const sla = useBsp((s) => s.sla);
  const back = useBsp((s) => s.back);
  const trig7 = useBsp((s) => s.trig7);
  const { predictLocked } = useLessonRuntime();

  const one = ONE[n];
  const bays = one ? [one] : undefined;
  if (n === 1) {
    const best = rankPatterns({ latency: wLatency, cost: wCost, complexity: wComplexity }, trig1)[0].id;
    return <PatternsBase lambda={{ lit: best === "lambda" ? ["merge"] : [] }} lakehouse={{ trigger: trig1, lit: best === "lakehouse" ? ["gold"] : [] }} />;
  }
  if (n === 2) {
    const r = lambdaReport(hour, view2);
    return <PatternsBase bays={bays} lambda={{ numbers: { batch: fmtUsd(r.batch), speed: fmtUsd(r.speed), serving: fmtUsd(r.shown) } }} />;
  }
  if (n === 3) {
    const d = driftView(days, together);
    const last = d.series[d.series.length - 1];
    return <PatternsBase bays={bays} lambda={{ drift: d.disagree, numbers: { batch: last ? fmtUsd(last.batch) : undefined, speed: last ? fmtUsd(last.speed) : undefined } }} />;
  }
  if (n === 4) return <PatternsBase bays={bays} kappa={{ belts: { replay: kappaBackfill(back, 1).possible ? "running" : "stopped" } }} />;
  if (n === 5) return <PatternsBase bays={bays} lakehouse={{ trigger: trig5 }} />;
  if (n === 6) return <PatternsBase bays={bays} lakehouse={{ trigger: predictLocked ? triggerFor(sla) : "hourly" }} />;
  if (n === 7) return <PatternsBase lakehouse={{ trigger: trig7 }} />;
  return <PatternsBase lakehouse={{ trigger: "hourly" }} />;
}
