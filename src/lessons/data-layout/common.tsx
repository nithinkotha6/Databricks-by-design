"use client";

import { useSim, usePassed } from "@/sim/context";
import type { StepScript } from "@/sim/player";
import { ControlSegmented } from "@/components/lesson/SceneOverlays";
import { QUERY_IDS, QUERY_SHORT, type QueryId } from "./model";
import { useLayout, type LayoutFields } from "./store";

/** When the query "fires" in a step's timeline (ms): the lit rooms, tiles and crates appear from here. */
export const T_FIRE = 700;
/** Timeline length of a step that only has its fire beat. */
export const T_END = 2200;

/** True once the step's query has fired. */
export function useFired(): boolean {
  return usePassed([T_FIRE]) > 0;
}

/** Restart the step (so the query fires again), then set the learner's choice. Reset wipes the step's slice, so the choice goes in after it. */
export function useRestart(): (patch: Partial<LayoutFields>) => void {
  const { player } = useSim();
  return (patch) => {
    player.reset();
    useLayout.getState().set(patch);
    player.play();
  };
}

export function QueryControl({ value, onPick, label = "Query" }: { value: QueryId; onPick: (q: QueryId) => void; label?: string }) {
  return <ControlSegmented<QueryId> label={label} value={value} onChange={onPick} options={QUERY_IDS.map((q) => ({ value: q, label: QUERY_SHORT[q] }))} />;
}

/** The step script of a step that fires one query: ready, fire, done. */
export const fireScript: StepScript = {
  duration: T_END,
  speeds: [1, 2],
  beats: [
    { id: "ready", label: "Ready", at: 0 },
    { id: "fire", label: "Query", at: T_FIRE },
    { id: "done", label: "Done", at: T_END - 200 },
  ],
};
