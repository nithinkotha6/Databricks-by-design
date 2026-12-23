"use client";

import { type ReactNode } from "react";
import { useSim } from "@/sim/context";
import { Callout } from "@/sim/primitives/plates";
import { Screen } from "@/sim/Stage";
import { QueueBase, SLOT_F, type AlertState } from "../repair-bay";
import { ErrorCard } from "./replays";
import { PROVENANCE } from "./model";

/* Shared bits of the ten steps: the base world, the error card layer and the restart helper. */

/** The base world, drawn once under every step: the incident queue (four slots and the replay floor). */
export function Base() {
  return <QueueBase />;
}

/** Where the real error card sits (frame coordinates, top left under the zone sign). */
export const ERR_RECT = [20, 70, 350, 330] as const;

export function ErrorLayer({ title, text, classes, says, empty, footer = PROVENANCE }: { title: string; text: string | null; classes: string[]; says?: string; empty?: string; footer?: string }) {
  return (
    <Screen>
      <Callout rect={ERR_RECT}>
        <ErrorCard title={title} text={text} classes={classes} says={says} empty={empty} footer={footer} />
      </Callout>
    </Screen>
  );
}

/** Reset wipes the step's slice, so a what-if restarts the step with reset first, then the learner's choices, then play. */
export function useRestart<T extends object>(set: (patch: Partial<T>) => void) {
  const { player } = useSim();
  return (patch: Partial<T>) => {
    player.reset();
    set(patch);
    player.play();
  };
}

/** The south edge of an alert's slot floor, for plates placed under a slot. */
export const slotFront = (i: number): readonly [number, number, number] => [(SLOT_F(i).c0 + SLOT_F(i).c1) / 2, SLOT_F(i).r1, 0];

export const alertWord = (s: AlertState): string => (s === "resolved" ? "Resolved" : s === "failed" ? "Failed again" : s === "working" ? "Fixing" : s === "alert" ? "Alert" : "Queued");

export function Pair({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4">{children}</div>;
}
