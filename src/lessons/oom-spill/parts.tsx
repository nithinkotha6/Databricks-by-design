"use client";

import { Box } from "@/sim/primitives/shapes";
import { BenchBase, Mover, Pallet, padAt, type LanePath } from "../repair-bay";
import type { PalletSize, PalletState } from "../spark-floor";

/* Shared pieces of the bench scenes of lesson 14.03: the persistent Base, a part carried along a lane, and the task pallets on the pads. */

export function Base() {
  return <BenchBase />;
}

/** One part (a sheet of paper on a small block; a crate for cached data) carried along a lane. It disappears on arrival: the bench draws what it holds. */
export function Carry({ path, t0, t1, crate = false }: { path: LanePath; t0: number; t1: number; crate?: boolean }) {
  return (
    <Mover path={path} t0={t0} t1={t1} showAfter={false}>
      <Box f={{ c0: -0.22, c1: 0.22, r0: -0.17, r1: 0.17, h: 0.2 }} mat={crate ? "crate" : "paper"} shadow={false} />
    </Mover>
  );
}

export interface PadItem {
  k: number;
  size?: PalletSize;
  state?: PalletState;
  skewed?: boolean;
  label?: string;
  count?: string;
}

/** The task pallets on the pads in front of the bench (pad k = 0–7). */
export function Pads({ items }: { items: readonly PadItem[] }) {
  return (
    <>
      {items.map((p) => (
        <Pallet key={p.k} c={padAt(p.k)[0]} r={padAt(p.k)[1]} size={p.size ?? "small"} state={p.state ?? "running"} scale={0.8} skewed={p.skewed} label={p.label} count={p.count} />
      ))}
    </>
  );
}
