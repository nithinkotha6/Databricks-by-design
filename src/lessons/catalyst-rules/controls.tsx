"use client";

import type { ReactNode } from "react";
import { useGate, useSim } from "@/sim/context";
import { LargeControl } from "../kit";
import type { RackCard } from "./rack";

/*
 * The gated "apply the rule" action of the Mechanism steps. The step's script holds at its `apply` beat (a soft gate: the transport's
 * play also applies it) until the learner clicks the rule's card on the rack, uses the control, or presses "Show me".
 */

export function useApply() {
  const { player } = useSim();
  const { waiting, released } = useGate("apply");
  return { waiting, released, apply: () => player.release("apply") };
}

/** The rule's card on the rack: a button while the step waits for it, then ✓. */
export function useApplyCard(active = true): RackCard {
  const { waiting, released, apply } = useApply();
  return { state: released ? "applied" : "available", active, onApply: waiting ? apply : undefined };
}

export function ApplyControl({ icon, label }: { icon: ReactNode; label: string }) {
  const { waiting, released, apply } = useApply();
  return (
    <LargeControl
      icon={icon}
      label={label}
      state={released ? "applied" : waiting ? "ready" : "wait"}
      disabled={!waiting}
      onClick={apply}
      title={waiting ? undefined : released ? "Replay the step to apply it again" : "The plan comes to the bench first"}
    />
  );
}
