"use client";

import { useEffect, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { useSim } from "@/sim/context";
import { pointAt } from "@/sim/path";
import { W } from "@/sim/iso";
import { Bot, type BotKind } from "@/sim/primitives/objects";
import { Hoverable } from "@/sim/primitives/Hoverable";

/**
 * A learner-triggered walk (an exploration, not part of the step's timeline): a bot walks a route
 * of world (c, r) waypoints at constant speed, then disappears. Mount it with `key={trigger}` so
 * each run freezes its own route. `children` receives the progress (0 → 1) for effects that follow
 * the walk, such as a gate lamp. Lessons with lots wrap it with their own lot-to-world mapping.
 */
export function Walker({
  route,
  ms,
  kind = "worker",
  label,
  objectId = "worker-bot",
  children,
}: {
  route: ReadonlyArray<readonly [number, number]>;
  ms: number;
  kind?: BotKind;
  label: { factory: string; real: string };
  objectId?: string;
  children?: (k: MotionValue<number>) => ReactNode;
}) {
  const { reduced } = useSim();
  const [frozen] = useState(() => route.map(([c, r]) => W(c, r)));
  const k = useMotionValue(0);
  useEffect(() => {
    const c = animate(k, 1, { duration: reduced ? 0.01 : ms / 1000, ease: "linear" });
    return () => c.stop();
  }, [k, ms, reduced]);
  const x = useTransform(k, (v) => pointAt(frozen, v)[0]);
  const y = useTransform(k, (v) => pointAt(frozen, v)[1]);
  const opacity = useTransform(k, (v): number => (v < 1 ? 1 : 0));
  return (
    <>
      <motion.g style={{ x, y, opacity }}>
        <Hoverable info={{ objectId, factory: label.factory, real: label.real }}>
          <Bot c={0} r={0} kind={kind} light="green" />
        </Hoverable>
      </motion.g>
      {children?.(k)}
    </>
  );
}
