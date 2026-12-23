"use client";

import { Floor } from "@/sim/primitives/shapes";
import { fmtSize, hubIn, ShuffleBin, SortingHub } from "../spark-floor";
import { ARRIVALS, CHIP_BYTES, M, N } from "./data";
import { MapperPallet, ReducerPallet } from "./parts";
import { binAt, HUB, MAPPER_R, reducerAt } from "./world";

const RING = "var(--focus-ring)";

/** Footprints of the three zones a plan line or a stage row points at. */
export const ZONE_HUB = { c0: HUB.c0 - 0.3, c1: HUB.c1 + 0.3, r0: HUB.r0 - 0.3, r1: HUB.r1 + 0.3, h: 0 };
export const ZONE_MAP = { c0: hubIn(0)[0] - 0.6, c1: hubIn(M - 1)[0] + 0.6, r0: MAPPER_R - 0.6, r1: MAPPER_R + 0.6, h: 0 };
export const ZONE_REDUCE = { c0: reducerAt(0)[0] - 0.6, c1: reducerAt(0)[0] + 0.6, r0: reducerAt(0)[1] - 0.6, r1: reducerAt(N - 1)[1] + 0.6, h: 0 };

/** The finished shuffle at rest: map pallets, the 12 bins, the hub, and the three reducer pallets (steps 5 and 9). */
export function RestingShuffle({ ringHub, ringMap, ringReduce, hubCount }: { ringHub?: boolean; ringMap?: boolean; ringReduce?: boolean; hubCount?: string }) {
  return (
    <>
      {ringHub && <Floor f={ZONE_HUB} stroke={RING} strokeWidth={2.5} />}
      {ringMap && <Floor f={ZONE_MAP} stroke={RING} strokeWidth={2.5} />}
      {ringReduce && <Floor f={ZONE_REDUCE} stroke={RING} strokeWidth={2.5} />}
      <SortingHub state="idle" count={hubCount} />
      {Array.from({ length: M }, (_, m) => (
        <MapperPallet key={m} m={m} state="done" />
      ))}
      {Array.from({ length: M }, (_, m) =>
        Array.from({ length: N }, (_, n) => {
          const [c, r] = binAt(m, n);
          return <ShuffleBin key={`${m}${n}`} c={c} r={r} n={n} fill={1} scale={0.9} hover={{ real: `Shuffle block · map task ${m} → reduce task ${n}` }} />;
        }),
      )}
      {Array.from({ length: N }, (_, n) => (
        <ReducerPallet key={n} n={n} state="done" count={fmtSize(ARRIVALS[n].length * CHIP_BYTES, 0)} />
      ))}
    </>
  );
}
