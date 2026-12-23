"use client";

import { BELT, ChangeSlip, diffOutPath, HallBase, intoDesk, Mover, SnapshotBinder, usePassedEach, type ChangeRecord } from "../change-desk";
import { DeliveryCart } from "../receiving-docks/parts";
import { SNAPT, LEAD } from "./model";
import { cartLane } from "./world";

export const LOGT = { gap: 450, ride: 3000 } as const;
export const logEnd = (slips: number) => LEAD + (slips - 1) * LOGT.gap + LOGT.ride + 600;

/** The log-based run of step 6: the source emits its change slips straight onto the belt, no snapshot and no diff machine. */
export function LogRun({ slips }: { slips: readonly ChangeRecord[] }) {
  return (
    <>
      <HallBase source={{ emitting: true }} />
      {slips.map((s, i) => (
        <Mover key={s.id} path={intoDesk()} t0={LEAD + i * LOGT.gap} t1={LEAD + i * LOGT.gap + LOGT.ride} ease={false} showAfter={false}>
          <ChangeSlip op={s.op} k={s.key} seq={s.seq} />
        </Mover>
      ))}
    </>
  );
}

/*
 * The snapshot run of steps 2 and 6: the cart brings snapshot N from the source to the belt zone, the diff machine compares it with N-1 (when N-1 is kept)
 * and prints the derived slips onto the belt. Time-driven: draw it inside <World>; same geometry as the Base underneath.
 */

export function SnapshotRun({ prior, slips }: { prior: boolean; slips: readonly ChangeRecord[] }) {
  const [gone, here, compared] = usePassedEach([SNAPT.go, SNAPT.arrive, SNAPT.printed]);
  const comparing = prior && here && !compared;
  return (
    <>
      <HallBase source={{ binder: !gone }} beltZone={{ diff: comparing ? "comparing" : "idle", binders: [...(prior ? (["a"] as const) : []), ...(here ? (["b"] as const) : [])] }} />
      <Mover path={cartLane("b")} t0={SNAPT.go} t1={SNAPT.arrive} showAfter={false}>
        <DeliveryCart state="arriving" load={0} />
        <SnapshotBinder h={0.3} label="N" />
      </Mover>
      {prior &&
        slips.map((s, i) => (
          <Mover key={s.id} path={diffOutPath(BELT.c1)} t0={SNAPT.printed + i * SNAPT.gap} t1={SNAPT.printed + i * SNAPT.gap + SNAPT.ride} ease={false} showAfter={false}>
            <ChangeSlip op={s.op} k={s.key} seq={s.seq} />
          </Mover>
        ))}
    </>
  );
}
