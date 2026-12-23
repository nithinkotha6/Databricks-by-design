"use client";

import { useEffect, type ReactNode } from "react";
import { animate, useMotionValue, useTransform } from "framer-motion";
import { DUR, EASE, sec } from "@/lib/tokens/motion";
import { useSim, useT } from "@/sim/context";
import { Plate } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import type { Fact } from "@/components/metrics/Facts";
import type { FactoryEvent } from "@/components/metrics/FactoryLog";
import type { StepKind } from "@/types/curriculum";
import { useLessonRuntime } from "../runtime";
import { kindOfSpec, PanelBody as SharedPanelBody, predictOf as sharedPredictOf, useLog as sharedUseLog } from "../kit";
import { PANELS, PLATES, type PlateSpec, type SceneKey } from "./spec";
import { clock } from "./story";

/*
 * Lesson 01.01's kit: the shared lesson kit (`../kit`) bound to this lesson's generated spec.
 * Generic pieces (overlays, controls, count plates, log parsing) are re-exported unchanged.
 */
export { AnchoredCount, ClockOverlay, ControlButton, ControlsOverlay, LargeControl, MiniOverlay, parseLog } from "../kit";

export const kindOf = (n: number): StepKind => kindOfSpec(PANELS[n]);

/** Body, action card, note, facts, and factory log for step `n` (copy from the storyboard, via the spec). */
export function PanelBody({ n, action, facts, log }: { n: number; action?: ReactNode; facts: Fact[]; log: FactoryEvent[] }) {
  return <SharedPanelBody spec={PANELS[n]} action={action} facts={facts} log={log} />;
}

export const predictOf = (n: number) => sharedPredictOf(PANELS[n]);

export const useLog = (n: number, times: number[], extra: FactoryEvent[] = []) => sharedUseLog(PANELS[n], String(n), times, extra);

/**
 * The step's sim clock as a live MotionValue string: `map` turns the playhead into sim seconds;
 * on the way out the digits roll from `roll.from` to `roll.to` (`dur-roll`; a jump in reduced motion).
 */
export function useStepClock(map: (t: number) => number, roll?: { from: number; to: number }, opts: Parameters<typeof clock>[1] = { secs: true }) {
  const t = useT();
  const { reduced } = useSim();
  const { leaving } = useLessonRuntime();
  const k = useMotionValue(0);
  useEffect(() => {
    if (!leaving || !roll) return;
    if (reduced) {
      k.set(1);
      return;
    }
    const c = animate(k, 1, { duration: sec(DUR.roll), ease: EASE.standard });
    return () => c.stop();
  }, [leaving, reduced, k, roll]);
  return useTransform([t, k], ([v, r]: number[]) => clock(r > 0 && roll ? roll.from + r * (roll.to - roll.from) : map(v), opts));
}

type PlateText = { factory?: string[]; technical?: string[] };

/**
 * The screen's label plates (S{n}.4) in two passes, leaders beneath plates. `show` filters
 * state-dependent plates; `text` swaps a plate's lines for its alternate state; `rect` moves a
 * plate off the object it would otherwise cover.
 */
export function ScenePlates({
  scene,
  show,
  text,
  rect,
}: {
  scene: SceneKey;
  show?: (p: PlateSpec, i: number) => boolean;
  text?: (p: PlateSpec, i: number) => PlateText | undefined;
  rect?: (p: PlateSpec, i: number) => [number, number, number, number] | undefined;
}) {
  const plates = PLATES[scene].map((p, i) => ({ p, i })).filter(({ p, i }) => show?.(p, i) ?? true);
  const props = (p: PlateSpec, i: number) => {
    const o = text?.(p, i);
    return { rect: rect?.(p, i) ?? p.rect, factory: o?.factory ?? p.factory, technical: o?.technical ?? p.technical, from: p.from, to: p.to };
  };
  return (
    <Screen>
      {plates.map(({ p, i }) => (
        <Plate key={`l${i}`} part="leader" {...props(p, i)} />
      ))}
      {plates.map(({ p, i }) => (
        <Plate key={`p${i}`} part="plate" {...props(p, i)} />
      ))}
    </Screen>
  );
}
