"use client";

import type { BeaconState } from "@/sim/primitives/objects";
import { FloorBase } from "../spark-floor";
import { Terminal } from "./parts";
import { useDriver } from "./store";

/*
 * The base world, drawn once under every step: the shared Spark floor with `executors` workstations of
 * `cores` bots each. It reads only the store; scenes push the busy bots and the booth light into it from
 * the playhead (see TaskField). The order terminal stands outside the cluster in the steps that use it.
 */

const EXTRA_OFF: BeaconState[] = ["green", "green", "green", "green", "off", "off", "off", "off"];

export function Base({ n }: { n: number }) {
  const executors = useDriver((s) => s.executors);
  const cores = useDriver((s) => s.cores);
  const busy = useDriver((s) => s.busy);
  const boothState = useDriver((s) => s.boothState);
  const scaled = useDriver((s) => s.scaled);
  const unpowered = n === 5 && !scaled;
  return (
    <g>
      <FloorBase executors={executors} cores={cores} busy={busy} boothState={boothState} beacons={unpowered ? EXTRA_OFF : undefined} />
      {(n === 2 || n === 6) && <Terminal />}
    </g>
  );
}
