"use client";

import { World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import { Box } from "@/sim/primitives/shapes";
import { AnchoredPlates, type PlateItem } from "../kit";
import { DispatchTicket, Mover, useStateAt, usePassedEach, type TicketState, type WriteMode } from "../dispatch-tower";
import { BATCH_ROWS, fateOf, rowsAfterNow, type WriteFate } from "./model";
import { RevenueTable, Slab, slabAt, type SlabState } from "./parts";
import { TABLE_F, TICKET_AT } from "./world";

/*
 * The write scene shared by step 7 (Break it) and step 8 (Fix it): task 6 appears as one ticket; each run of it (the first try, then `reruns` re-runs by retry or by repair)
 * sends its batch of 1,200 rows to the revenue table. What the table does with a re-write depends on how the task writes (`mode`): append adds it again, MERGE matches it
 * on the key, replaceWhere swaps the same slice in, a transaction ID makes Delta ignore it. The first runs fail on their last step; the last one succeeds.
 */

const FIRST = 900;
const GAP = 2900;
const FLIGHT = 1100;
/** When run `i` starts, sends its batch, and the batch arrives. */
export const writeAt = (i: number) => ({ start: FIRST + i * GAP - 600, send: FIRST + i * GAP, arrive: FIRST + i * GAP + FLIGHT, settle: FIRST + i * GAP + FLIGHT + 500 });
export const writeEnd = (reruns: number): number => writeAt(reruns).settle + 1600;

const PLINTH = { c0: TICKET_AT[0] - 1.6, c1: TICKET_AT[0] + 1.6, r0: TICKET_AT[1] - 1.6, r1: TICKET_AT[1] + 1.6, h: 0.5 };

export const CODE: Record<WriteMode, { factory: string[]; tech: string[] }> = {
  append: { factory: ["WRITE: BLIND APPEND"], tech: ["INSERT INTO contoso.gold.revenue", "SELECT * FROM batch"] },
  merge: { factory: ["WRITE: MERGE ON THE KEY"], tech: ["MERGE INTO contoso.gold.revenue t", "USING batch s ON t.order_id = s.order_id", "WHEN MATCHED THEN UPDATE SET *", "WHEN NOT MATCHED THEN INSERT *"] },
  "replace-where": { factory: ["WRITE: REPLACE ONE SLICE"], tech: ['df.write.mode("overwrite")', '  .option("replaceWhere",', "    \"order_date = '2026-12-05'\")"] },
  "txn-id": { factory: ["WRITE: WITH A TRANSACTION ID"], tech: ['df.write.option("txnAppId", "nightly")', '  .option("txnVersion", 20261205)'] },
};

const FATE_TEXT: Record<WriteFate, { factory: string[]; tech: string[]; ring: string }> = {
  added: { factory: ["SAME ROWS ADDED AGAIN"], tech: ["rows appended twice", "no error raised"], ring: "var(--danger-text)" },
  matched: { factory: ["MATCHED ON THE KEY:", "UPDATED, NOT ADDED"], tech: ["WHEN MATCHED: UPDATE", "0 rows inserted"], ring: "var(--success-text)" },
  swapped: { factory: ["THE SAME SLICE", "IS REPLACED"], tech: ["replaceWhere: slice rewritten", "same row count"], ring: "var(--success-text)" },
  ignored: { factory: ["ALREADY WRITTEN:", "IGNORED"], tech: ["same txnAppId + txnVersion", "write skipped by Delta"], ring: "var(--success-text)" },
};

export function useWrites(mode: WriteMode, reruns: number) {
  const times = Array.from({ length: reruns + 1 }, (_, i) => writeAt(i));
  const starts = usePassedEach(times.map((t) => t.start));
  const arrived = usePassedEach(times.map((t) => t.arrive));
  const ran = starts.filter(Boolean).length;
  const count = arrived.filter(Boolean).length;
  const rows = rowsAfterNow(mode, count);
  const slabs: SlabState[] = mode === "append" ? Array.from({ length: count }, (_, i): SlabState => (i === 0 ? "live" : "dup")) : count > 0 ? ["live"] : [];
  const last = count > 0 ? fateOf(mode, count - 1) : null;
  return { ran, count, rows, slabs, last, dup: Math.max(0, rows - BATCH_ROWS) };
}

export function WriteScene({ station, mode, reruns }: { station: Station; mode: WriteMode; reruns: number }) {
  const { ran, count, rows, slabs, last } = useWrites(mode, reruns);
  const changes: Array<readonly [number, TicketState]> = Array.from({ length: reruns + 1 }, (_, i) => {
    const t = writeAt(i);
    return [[t.start, "running"], [t.settle, i < reruns ? "failed" : "succeeded"]] as const;
  }).flat();
  const state = useStateAt<TicketState>(changes, "waiting");
  const retry = ran >= 2 ? { n: Math.min(2, ran - 1), max: 2 } : undefined;
  const tokenAt = (i: number) => slabAt(mode === "append" ? i : 0);
  const items: PlateItem[] = [
    { id: "code", at: [TICKET_AT[0], TICKET_AT[1] - 0.4, 3.9], dx: -30, dy: -28, factory: CODE[mode].factory, technical: CODE[mode].tech },
  ];
  if (count > 0) {
    const f = last ?? "added";
    const dupNow = mode === "append" && count > 1;
    const ft = FATE_TEXT[dupNow ? "added" : f === "added" ? "added" : f];
    if (count > 1 || mode !== "append") items.push({ id: "fate", at: [TABLE_F.c0 + 3, TABLE_F.r0 - 0.2, 1.2], dx: 20, dy: -40, ring: ft.ring, factory: ft.factory, technical: ft.tech });
  }
  items.push({ id: "rows", at: [TABLE_F.c1 - 0.6, TABLE_F.r1 - 0.2, 0.4], dx: 24, dy: 40, ring: rows > BATCH_ROWS ? "var(--danger-text)" : undefined, factory: [`${rows.toLocaleString("en-US")} ROWS IN THE TABLE`], technical: [`${rows.toLocaleString("en-US")} rows`, "illustrative"] });
  return (
    <>
      <World>
        <Box f={PLINTH} mat="machine" />
        <DispatchTicket c={TICKET_AT[0]} r={TICKET_AT[1]} h={2.4} label="gold_revenue" type="sql" state={state} retry={retry} scale={1.7} />
        <RevenueTable slabs={slabs} />
        {Array.from({ length: reruns + 1 }, (_, i) => {
          const t = writeAt(i);
          const [c, r] = tokenAt(i);
          const fate = fateOf(mode, i);
          return (
            <Mover key={i} path={[[TICKET_AT[0] + 2.2, TICKET_AT[1], 1.6], [c, r, 0.5]]} t0={t.send} t1={t.arrive} showAfter={false}>
              <Slab ghost={fate === "ignored"} />
            </Mover>
          );
        })}
      </World>
      <AnchoredPlates station={station} items={items} />
    </>
  );
}
