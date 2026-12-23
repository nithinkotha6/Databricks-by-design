"use client";

import { useAfter } from "@/sim/context";
import { World } from "@/sim/Stage";
import { AnchoredPlates, type PlateItem } from "../kit";
import { hubToSlot, Mover, Pallet, queueSlot, slotOf, slotTop, SortingHub, useStateAt, type PalletSize } from "../spark-floor";
import { fmtBig, fmtCount, SLOTS, sizeOfTask, type Run } from "./data";
import { HUB, ST } from "./world";

/* The shared scene of steps 6 and 7: a big shuffle's reduce stage on 32 slots, one pallet per task. */

export const RUN_T = { queue: 1200, run: 1800, spill: 4400, end: 6200 } as const;

/** Pad pallets keep the same footprint (about 0.33 tile) and differ in height: the height is the task's data. */
const PAD_SCALE: Record<PalletSize, number> = { small: 0.55, medium: 0.42, large: 0.34, huge: 0.3 };
const QUEUE_SHOWN = 30;

function TaskPallet({ g, size, spills }: { g: number; size: PalletSize; spills: boolean }) {
  const { bay, core } = slotOf(g, 8);
  const state = useStateAt<"running" | "spilled">([[RUN_T.spill, spills ? "spilled" : "running"]], "running");
  const t0 = RUN_T.run + g * 55;
  return (
    <Mover path={hubToSlot(bay, core, g % 3)} t0={t0} t1={t0 + 1300}>
      <Pallet c={0} r={0} size={size} scale={PAD_SCALE[size]} state={state} />
    </Mover>
  );
}

export function RunScene({ run }: { run: Run }) {
  const size = sizeOfTask(run.perTask);
  const queued = useAfter(RUN_T.queue);
  const waiting = Math.max(0, run.tasks - SLOTS);
  const hub = useStateAt<"idle" | "writing" | "fetching">([[0, "writing"], [RUN_T.queue, "fetching"], [RUN_T.spill, "idle"]], "writing");
  const hubTop: [number, number, number] = [(HUB.c0 + HUB.c1) / 2, (HUB.r0 + HUB.r1) / 2, HUB.h];
  const [qc, qr] = queueSlot(Math.min(14, Math.max(0, Math.min(waiting, QUEUE_SHOWN) - 1)));
  const afterSpill = useAfter(RUN_T.spill);
  const spilled = run.spills && afterSpill;
  const [pc, pr, ph] = slotTop(0, 3, 0.55);
  const items: PlateItem[] = [
    { id: "hub", at: hubTop, dx: -10, dy: -52, factory: [`EXCHANGE: N = ${fmtCount(run.partitions)}`], technical: [`hashpartitioning(…, ${fmtCount(run.partitions)})`, "spark.sql.shuffle.partitions"] },
    ...(queued && waiting > 0 ? [{ id: "queue", at: [qc, qr, 0.3], dx: -150, dy: -26, factory: [`${fmtCount(waiting)} TASKS WAITING`], technical: ["queued tasks", `${run.waves} waves on ${SLOTS} slots`] } satisfies PlateItem] : []),
    ...(queued
      ? [
          {
            id: "task",
            at: [pc, pr, ph],
            dx: -20,
            dy: -40,
            ring: spilled ? "var(--warning-text)" : undefined,
            factory: [`${fmtBig(run.perTask)} PER TASK`, spilled ? "DOES NOT FIT: SPILLS" : "FITS IN MEMORY"],
            technical: [`partition ${fmtBig(run.perTask)}`, spilled ? "Spill (disk) > 0" : "no spill"],
          } satisfies PlateItem,
        ]
      : []),
  ];
  return (
    <>
      <World>
        <SortingHub state={hub} count={`N=${fmtCount(run.partitions)}`} />
        {queued &&
          Array.from({ length: Math.min(waiting, QUEUE_SHOWN) }, (_, q) => {
            const [c, r] = queueSlot(q);
            return <Pallet key={q} c={c} r={r} size={size} scale={0.6} state="queued" />;
          })}
        {Array.from({ length: SLOTS }, (_, g) => (
          <TaskPallet key={g} g={g} size={size} spills={run.spills} />
        ))}
      </World>
      <AnchoredPlates station={ST.run} items={items} />
    </>
  );
}
