"use client";

import { Floor } from "@/sim/primitives/shapes";
import { Hoverable } from "@/sim/primitives/Hoverable";
import { Dim } from "@/sim/primitives/yard";
import { GateBase, GRANTS, principalsOf, useStateAt, YardBase, type DeskState, type LampState } from "../security-office";
import { CHRIS_PRINCIPALS, FIXED_GRANTS, planWalk, T1, T2, T3, T4, userFor, WHAT_IF_GRANTS, type Change } from "./model";
import { PAD_INFO } from "./parts";
import { useAccess } from "./store";
import { PAD } from "./world";

/*
 * The base world, drawn once under every step: the shared gate zone (security office, key-box, badge desk, three turnstile gates), the compute pad
 * in its east corner and the managed lot of the yard. The desk and the lamps follow the step's playhead (steps 1-4: the walk) or rest open (5-9);
 * the learner's choices come from the store.
 */

const OPEN: Change<LampState> = [[0, "open"]];
const NONE: Change<LampState> = [];

interface Plan {
  desk: Change<DeskState>;
  lamps: readonly [Change<LampState>, Change<LampState>, Change<LampState>];
}

function usePlan(n: number): Plan {
  const who = useAccess((s) => s.who);
  const fix = useAccess((s) => s.fix);
  if (n === 1) return { desk: [[T1.desk, "checking"]], lamps: [NONE, NONE, NONE] };
  if (n === 2) return { desk: [[T2.desk, "checking"]], lamps: [NONE, NONE, NONE] };
  if (n === 3) return planWalk(principalsOf(userFor(who)), GRANTS, T3.t0);
  if (n === 4) return planWalk(CHRIS_PRINCIPALS, fix ? FIXED_GRANTS : WHAT_IF_GRANTS, T4.t0);
  return { desk: [[0, "granted"]], lamps: [OPEN, OPEN, OPEN] };
}

export function Base({ n }: { n: number }) {
  const plan = usePlan(n);
  const desk = useStateAt<DeskState>(plan.desk, "idle");
  const g1 = useStateAt<LampState>(plan.lamps[0], "off");
  const g2 = useStateAt<LampState>(plan.lamps[1], "off");
  const g3 = useStateAt<LampState>(plan.lamps[2], "off");
  return (
    <>
      <GateBase desk={desk} gates={[g1, g2, g3]} labels={n !== 6 && n !== 7} dim={n === 6 || n === 7} />
      <Dim on={n < 5}>
        <Hoverable info={PAD_INFO}>
          <Floor f={PAD} fill="color-mix(in srgb, var(--mat-machine-base) 22%, transparent)" stroke="var(--scene-lane)" dash="4 3" />
        </Hoverable>
      </Dim>
      <YardBase lots={["managed"]} dim={n < 6} />
    </>
  );
}
